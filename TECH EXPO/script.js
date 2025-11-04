  // --- DATABASE (Mock Data) ---
        const MOCK_ROUTES_DATA = [
            {
                id: 1,
                name: "Blue Line: IIT Gate to PSIT Kanpur", 
                color: "#3b82f6", // Blue
                routeDistance: 8.5, 
                schedule: [
                    '08:00', '08:30', '09:00', '09:30', '10:00', 
                    '10:30', '11:00', '11:30'
                ],
                stops: [
                    { name: "IIT Kanpur Gate", x: 10, y: 15, index: 0 },
                    { name: "Kalyanpur (Main Road)", x: 25, y: 35, index: 1 },
                    { name: "Motijheel Ground", x: 40, y: 50, index: 2 },
                    { name: "Naveen Market", x: 60, y: 65, index: 3 },
                    { name: "Civil Lines", x: 80, y: 80, index: 4 },
                    { name: "PSIT Kanpur", x: 90, y: 70, index: 5 } 
                ],
                buses: [
                    { id: 101, stopIndex: 0, progress: 0.1, status: 'live', angle: 0 }, 
                    { id: 102, stopIndex: 3, progress: 0.5, status: 'live', angle: 0 } 
                ]
            },
            {
                id: 2,
                name: "Red Line: Bithoor to PSIT Kanpur", 
                color: "#ef4444", // Red
                routeDistance: 10.0, 
                schedule: [
                    '08:15', '08:45', '09:15', '09:45', '10:15', 
                    '10:45', '11:15'
                ],
                stops: [
                    { name: "Bithoor", x: 10, y: 80, index: 0 },
                    { name: "GT Road (Near Mandhana)", x: 30, y: 70, index: 1 },
                    { name: "Panki Temple Road", x: 50, y: 50, index: 2 },
                    { name: "Govind Nagar", x: 65, y: 35, index: 3 },
                    { name: "Jajmau Tannery Area", x: 80, y: 20, index: 4 },
                    { name: "PSIT Kanpur", x: 90, y: 10, index: 5 } 
                ],
                buses: [
                    { id: 201, stopIndex: 1, progress: 0.3, status: 'live', angle: 0 }
                ]
            },
             {
                id: 3,
                name: "Green Line: Railway Station to PSIT Kanpur", 
                color: "#22c55e", // Green
                routeDistance: 7.0, 
                schedule: [
                    '08:00', '08:40', '09:20', '10:00', 
                    '10:40', '11:20'
                ],
                stops: [
                    { name: "Kanpur Central Railway Station", x: 5, y: 50, index: 0 },
                    { name: "Phool Bagh", x: 20, y: 65, index: 1 },
                    { name: "Rawatpur Crossing", x: 45, y: 75, index: 2 },
                    { name: "Kakadeo Market", x: 70, y: 85, index: 3 },
                    { name: "PSIT Kanpur", x: 95, y: 60, index: 4 } 
                ],
                buses: [
                    { id: 301, stopIndex: 0, progress: 0.2, status: 'live', angle: 0 }
                ]
            }
        ];

        // --- GLOBAL VARIABLES & CONSTANTS ---
        let currentRoute = null;
        let animationFrameId = null;
        let lastTimestamp = 0;
        const AVG_BUS_SPEED_KMPH = 25; 

        // --- DOM Elements ---
        const headerTitle = document.getElementById('header-title');
        const routeListContainer = document.getElementById('route-list');
        const allStopsListContainer = document.getElementById('all-stops-list');
        const mapContainer = document.getElementById('map-container');
        const mapTitle = document.getElementById('map-route-title');
        const backButton = document.getElementById('back-button');
        const busDetailsPanel = document.getElementById('bus-details-panel');
        const navButtons = document.querySelectorAll('.nav-btn');
        const upcomingScheduleContainer = document.getElementById('upcoming-schedule');
        const routeSearch = document.getElementById('route-search');

        // --- SERVICE LAYER: DATA AND LOGIC ABSTRACTION ---
        const BusTrackerService = {
            routes: MOCK_ROUTES_DATA,

            getRouteById(routeId) {
                return this.routes.find(r => r.id === routeId);
            },

            getBusCoordinates(route, stopIndex, progress) {
                const numStops = route.stops.length;
                const start = route.stops[stopIndex];
                const end = route.stops[(stopIndex + 1) % numStops]; 

                const x = start.x + (end.x - start.x) * progress;
                const y = start.y + (end.y - start.y) * progress;
                return { x, y };
            },

            getSegmentDistance(stop1, stop2) {
                const dx = stop2.x - stop1.x;
                const dy = stop2.y - stop1.y;
                return Math.sqrt(dx * dx + dy * dy);
            },

            getRouteLength(route) {
                let length = 0;
                for (let i = 0; i < route.stops.length; i++) {
                    const start = route.stops[i];
                    const end = route.stops[(i + 1) % route.stops.length];
                    length += this.getSegmentDistance(start, end);
                }
                return length;
            },

            calculateETA(route, bus) {
                const routeLength = this.getRouteLength(route);
                const segmentLength = this.getSegmentDistance(
                    route.stops[bus.stopIndex], 
                    route.stops[(bus.stopIndex + 1) % route.stops.length]
                );
                
                const remainingSegmentDistance = segmentLength * (1 - bus.progress);

                const totalRouteTimeHours = route.routeDistance / AVG_BUS_SPEED_KMPH;
                const remainingProgressRatio = remainingSegmentDistance / routeLength;
                const timeInMinutes = remainingProgressRatio * totalRouteTimeHours * 60;

                if (timeInMinutes < 0.5) return 'Arriving now';
                if (timeInMinutes < 2.0) return '~2 mins';
                
                return `~${Math.max(1, Math.round(timeInMinutes))} mins`;
            }
        };

        // --- PAGE NAVIGATION AND UX ---

        function setActiveNav(pageId) {
            navButtons.forEach(btn => {
                const btnPage = btn.id.split('-')[1]; 
                
                btn.classList.remove('active');
                btn.querySelector('i').classList.remove('ph-fill');
                btn.querySelector('i').classList.add('ph');
                
                if (pageId.includes(btnPage) || (btnPage === 'routes' && pageId === 'route-selection-page')) {
                    btn.classList.add('active');
                    btn.querySelector('i').classList.add('ph-fill');
                    btn.querySelector('i').classList.remove('ph');
                }
            });
        }


        function toggleDetailsPanel(isVisible, content = null) {
            if (isVisible) {
                if (content) {
                    busDetailsPanel.innerHTML = content;
                }
                busDetailsPanel.classList.add('visible');
            } else {
                busDetailsPanel.classList.remove('visible');
                setTimeout(() => {
                    busDetailsPanel.innerHTML = '<p class="text-base text-gray-500 text-center font-semibold">Tap on a bus or stop for real-time information.</p>';
                }, 350); 
            }
        }

        function showPage(pageId, pageTitle = "PSIT Bus Tracker") { // बदला गया
            document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
            
            const newPage = document.getElementById(pageId);
            if (newPage) newPage.classList.add('active');
            
            headerTitle.textContent = pageTitle;
            setActiveNav(pageId);
            toggleDetailsPanel(false); 

            if (pageId === 'map-view-page') {
                backButton.classList.remove('invisible');
                startSimulation(); 
            } else {
                backButton.classList.add('invisible');
                stopSimulation(); 
            }

            if (pageId === 'map-view-page' && currentRoute) {
                renderMap(currentRoute);
            }
            if (pageId === 'stops-page') {
                headerTitle.textContent = 'All Kanpur Stops';
            }
        }


        // --- RENDER FUNCTIONS ---

        function renderUpcomingSchedule() {
            upcomingScheduleContainer.innerHTML = '';
            const now = new Date();
            const nowMinutes = now.getHours() * 60 + now.getMinutes();
            const upcomingItems = [];

            BusTrackerService.routes.forEach(route => {
                route.schedule.forEach(timeStr => {
                    const [hour, minute] = timeStr.split(':').map(Number);
                    const scheduleMinutes = hour * 60 + minute;
                    const timeDiff = scheduleMinutes - nowMinutes;

                    if (timeDiff > 0 && timeDiff <= 120) { 
                        const timeText = timeDiff <= 15 ? 
                            `<span class="font-black text-red-600">${timeDiff} mins</span>` : 
                            `<span class="font-bold text-green-600">${timeDiff} mins</span>`;

                        upcomingItems.push({
                            timeDiff: timeDiff,
                            html: `
                                <div class="flex items-center justify-between border-b border-yellow-300/50 py-2">
                                    <p class="font-extrabold text-gray-900 flex items-center">
                                        <span class="text-xl mr-2" style="color: ${route.color};">🚌</span>
                                        ${route.name.split(':')[0]}
                                    </p>
                                    <p class="text-base">Departs in ${timeText} (${timeStr})</p>
                                </div>
                            `
                        });
                    }
                });
            });

            if (upcomingItems.length === 0) {
                 upcomingScheduleContainer.innerHTML = '<p class="text-gray-600 text-center py-2 font-medium">No scheduled departures soon.</p>';
                 return;
            }

            upcomingItems.sort((a, b) => a.timeDiff - b.timeDiff).slice(0, 4).forEach(item => {
                upcomingScheduleContainer.innerHTML += item.html;
            });
        }

        function renderRouteList(searchTerm = '') {
            routeListContainer.innerHTML = '';
            const lowerCaseSearch = searchTerm.toLowerCase();

            const filteredRoutes = BusTrackerService.routes.filter(route => 
                route.name.toLowerCase().includes(lowerCaseSearch) ||
                route.id.toString().includes(lowerCaseSearch) ||
                route.stops.some(stop => stop.name.toLowerCase().includes(lowerCaseSearch))
            );

            if (filteredRoutes.length === 0) {
                routeListContainer.innerHTML = `<p class="text-gray-500 p-4 text-center">No routes found matching "${searchTerm}".</p>`;
                return;
            }

            filteredRoutes.forEach(route => {
                const liveBuses = route.buses.length;
                const liveStatus = liveBuses > 0 
                    ? `<span class="text-green-600 font-extrabold flex items-center"><span class="emoji-bus text-xl mr-1 pulse-live">🚌</span> ${liveBuses} LIVE</span>`
                    : `<span class="text-yellow-600 font-extrabold flex items-center"><i class="ph ph-clock text-xl mr-1"></i> SCHEDULED</span>`;

                const routeElement = document.createElement('div');
                routeElement.className = 'app-card p-5 cursor-pointer flex items-center justify-between';
                routeElement.innerHTML = `
                    <div>
                        <p class="text-lg font-black text-gray-900">${route.name.split(':')[0]} <span class="text-sm font-semibold text-gray-500">ID ${route.id}</span></p>
                        <p class="text-xs text-gray-600 mt-1">${route.stops[0].name} &rarr; ${route.stops[route.stops.length - 1].name}</p>
                    </div>
                    <div class="flex flex-col items-end space-y-1">
                        ${liveStatus}
                        <i class="ph ph-arrow-circle-right text-3xl text-indigo-500 hover:text-indigo-700"></i>
                    </div>
                `;
                
                routeElement.addEventListener('click', () => {
                    selectRoute(route.id);
                });

                routeListContainer.appendChild(routeElement);
            });
        }
        
        function renderAllStops() {
            allStopsListContainer.innerHTML = '';
            const allStops = new Map();
            
            BusTrackerService.routes.forEach(route => {
                route.stops.forEach(stop => {
                    if (!allStops.has(stop.name)) {
                        allStops.set(stop.name, []);
                    }
                    allStops.get(stop.name).push(route);
                });
            });

            Array.from(allStops.keys()).sort().forEach(stopName => {
                const servingRoutes = allStops.get(stopName);
                const routeBadges = servingRoutes.map(route => `
                    <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-black text-white shadow-md" style="background-color: ${route.color};">
                        ${route.name.split(':')[0].trim()}
                    </span>
                `).join('');

                const stopElement = document.createElement('div');
                stopElement.className = 'app-card p-5 flex flex-col space-y-2';
                stopElement.innerHTML = `
                    <p class="font-black text-lg text-gray-900 flex items-center">
                        <i class="ph ph-signpost-fill text-2xl text-green-600 mr-2"></i>
                        ${stopName}
                    </p>
                    <div class="text-sm text-gray-600 ml-5 flex flex-wrap gap-2">${routeBadges}</div>
                `;
                allStopsListContainer.appendChild(stopElement);
            });
        }

        function selectRoute(routeId) {
            const route = BusTrackerService.getRouteById(routeId);
            if (!route) return;

            currentRoute = route;
            mapTitle.textContent = `${route.name.split(':')[0]} Route (ID: ${route.id})`;
            renderMap(route);
            showPage('map-view-page', route.name.split(':')[0].trim());
        }

        function renderMap(route) {
            mapContainer.querySelectorAll('.route-line, .bus-stop, .emoji-bus').forEach(el => {
                el.remove();
            });

            const mapWidth = mapContainer.clientWidth;
            const mapHeight = mapContainer.clientHeight;
            
            // 1. Render Route Line Segments
            for (let i = 0; i < route.stops.length; i++) {
                const start = route.stops[i];
                const end = route.stops[(i + 1) % route.stops.length]; 

                const startX = (start.x / 100) * mapWidth;
                const startY = (start.y / 100) * mapHeight;
                const endX = (end.x / 100) * mapWidth;
                const endY = (end.y / 100) * mapHeight;

                const dx = endX - startX;
                const dy = endY - startY;
                const distance = Math.sqrt(dx * dx + dy * dy);
                const angle = Math.atan2(dy, dx) * (180 / Math.PI); 

                const line = document.createElement('div');
                line.className = 'route-line';
                line.style.cssText = `
                    background-color: ${route.color};
                    left: ${startX}px;
                    top: ${startY}px;
                    width: ${distance}px;
                    transform: rotate(${angle}deg);
                    z-index: 5;
                `;
                mapContainer.appendChild(line);
            }

            // 2. Render Bus Stops
            route.stops.forEach((stop) => {
                const stopX = (stop.x / 100) * mapWidth;
                const stopY = (stop.y / 100) * mapHeight;

                const stopEl = document.createElement('div');
                stopEl.className = 'bus-stop';
                stopEl.style.left = `${stopX}px`;
                stopEl.style.top = `${stopY}px`;
                stopEl.title = stop.name; 
                stopEl.onclick = () => showStopDetails(stop, route);

                mapContainer.appendChild(stopEl);
            });

            // 3. Render Bus Icons using Emojis
            route.buses.forEach(bus => {
                let busEl = document.getElementById(`bus-${bus.id}`);
                if (!busEl) {
                    busEl = document.createElement('span'); 
                    busEl.className = 'emoji-bus pulse-live'; 
                    busEl.id = `bus-${bus.id}`;
                    busEl.textContent = '🚌'; 
                    busEl.onclick = () => showBusDetails(bus, route);
                    mapContainer.appendChild(busEl);
                }
                
                const { x, y } = BusTrackerService.getBusCoordinates(route, bus.stopIndex, bus.progress);
                const angle = bus.angle || 0; 

                busEl.style.left = `${x}%`;
                busEl.style.top = `${y}%`;
                busEl.style.transform = `translate(-50%, -50%) rotate(${angle}deg)`;
            });
        }

        // --- BUS MOVEMENT SIMULATION (Core Logic) ---

        function animateBusMovement(timestamp) {
            if (!lastTimestamp) lastTimestamp = timestamp;
            
            const deltaTime = (timestamp - lastTimestamp) / 1000; 
            
            if (currentRoute) {
                const routeLength = BusTrackerService.getRouteLength(currentRoute);
                const speedScaleFactor = routeLength / currentRoute.routeDistance; 
                const busSpeedProgressPerSecond = (AVG_BUS_SPEED_KMPH * 1000) / (speedScaleFactor * 3600); 
                const progressDelta = busSpeedProgressPerSecond * deltaTime; 
                
                currentRoute.buses.forEach(bus => {
                    const { x: prevX, y: prevY } = BusTrackerService.getBusCoordinates(currentRoute, bus.stopIndex, bus.progress);
                    
                    bus.progress += progressDelta;
                    
                    if (bus.progress >= 1) {
                        const nextStopIndex = (bus.stopIndex + 1) % currentRoute.stops.length;
                        bus.stopIndex = nextStopIndex;
                        bus.progress -= 1; 

                        const detailsPanelContent = busDetailsPanel.querySelector('h4');
                        if (detailsPanelContent && detailsPanelContent.textContent.includes(`Bus #${bus.id}`)) {
                            showBusDetails(bus, currentRoute);
                        }
                    }

                    const { x, y } = BusTrackerService.getBusCoordinates(currentRoute, bus.stopIndex, bus.progress);
                    
                    const busEl = document.getElementById(`bus-${bus.id}`);
                    if (busEl) {
                        busEl.style.left = `${x}%`;
                        busEl.style.top = `${y}%`;

                        const dx = x - prevX;
                        const dy = y - prevY;

                        if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) {
                            const angle = Math.atan2(dy, dx) * (180 / Math.PI);
                            const rotationAngle = angle; 
                            
                            busEl.style.transform = `translate(-50%, -50%) rotate(${rotationAngle}deg)`;
                            bus.angle = rotationAngle; 
                        } else if (bus.angle) {
                             busEl.style.transform = `translate(-50%, -50%) rotate(${bus.angle}deg)`;
                        } else {
                             busEl.style.transform = `translate(-50%, -50%)`;
                        }
                    }
                });
            }

            lastTimestamp = timestamp;
            animationFrameId = requestAnimationFrame(animateBusMovement);
        }

        function startSimulation() {
            stopSimulation(); 
            lastTimestamp = 0; 
            animationFrameId = requestAnimationFrame(animateBusMovement);
        }

        function stopSimulation() {
            if (animationFrameId) {
                cancelAnimationFrame(animationFrameId);
                animationFrameId = null;
            }
        }

        // --- DETAIL PANEL FUNCTIONS ---

        function showBusDetails(bus, route) {
            const nextStop = route.stops[(bus.stopIndex + 1) % route.stops.length];
            const eta = BusTrackerService.calculateETA(route, bus);

            const content = `
                <h4 class="font-black text-2xl text-red-600 flex items-center border-b border-gray-100 pb-3">
                    <span class="emoji-bus text-3xl mr-2" style="position: static; transform: none;">🚌</span> 
                    Bus #${bus.id} <span class="text-base font-semibold text-gray-500 ml-2">(${route.name.split(':')[0].trim()})</span>
                </h4>
                <div class="mt-4 space-y-3">
                    <p class="text-lg text-gray-800 flex items-center">
                        <i class="ph ph-pin-simple-fill text-indigo-500 mr-2"></i>
                        Next Stop: <strong class="ml-1 font-extrabold">${nextStop.name}</strong>
                    </p>
                    <p class="text-sm text-gray-600 flex items-center bg-green-50 p-3 rounded-xl shadow-inner border-l-4 border-green-500">
                        <i class="ph ph-timer-fill text-green-600 text-xl mr-2"></i>
                        ETA: <strong class="text-2xl ml-1 ${eta === 'Arriving now' ? 'text-red-600 font-black animate-pulse' : 'text-green-600 font-black'}">${eta}</strong>
                    </p>
                    <p class="text-xs text-gray-500 flex items-center pt-2 border-t border-gray-100 font-semibold">
                        <i class="ph ph-gauge text-sm mr-2"></i>
                        Average Speed: ${AVG_BUS_SPEED_KMPH} km/h 
                    </p>
                </div>
            `;
            toggleDetailsPanel(true, content);
        }

        function showStopDetails(stop, route) {
             const nextDeparture = route.schedule.find(time => {
                const [h, m] = time.split(':').map(Number);
                const now = new Date();
                const nowMinutes = now.getHours() * 60 + now.getMinutes();
                return (h * 60 + m) > nowMinutes; 
            }) || 'No scheduled departures soon';

            const content = `
                <h4 class="font-black text-2xl text-indigo-800 flex items-center border-b border-gray-100 pb-3">
                    <i class="ph ph-signpost-fill text-3xl text-green-600 mr-2"></i> 
                    ${stop.name} Stop
                </h4>
                <div class="mt-4 space-y-3">
                    <p class="text-lg text-gray-800 flex items-center">
                        <i class="ph ph-map-trifold-fill text-indigo-600 mr-2"></i>
                        Route: <strong class="ml-1 font-extrabold" style="color: ${route.color};">${route.name.split(':')[0]}</strong>
                    </p>
                    <p class="text-base text-gray-600 flex items-center bg-blue-50 p-3 rounded-xl shadow-inner border-l-4 border-blue-500">
                        <i class="ph ph-clock-counter-clockwise text-blue-600 text-xl mr-2"></i>
                        Next Scheduled Bus: <strong class="ml-1 font-black">${nextDeparture}</strong>
                    </p>
                    <div class="text-xs text-gray-500 pt-2 border-t border-gray-100 font-semibold">
                        <p class="font-bold mb-1">Stops on this route:</p>
                        <p>${route.stops.map(s => s.name.split(' ')[0]).join(' → ')}</p>
                    </div>
                </div>
            `;
            toggleDetailsPanel(true, content);
        }

        // --- INITIALIZATION ---
        
        document.addEventListener('DOMContentLoaded', () => {
            renderRouteList();
            renderAllStops(); 
            renderUpcomingSchedule();
            toggleDetailsPanel(false); 

            document.getElementById('nav-routes').addEventListener('click', () => {
                showPage('route-selection-page', 'PSIT Bus Tracker'); // बदला गया
            });
            document.getElementById('nav-stops').addEventListener('click', () => {
                showPage('stops-page', 'All Kanpur Stops');
            });
            document.getElementById('nav-tickets').addEventListener('click', () => {
                showPage('tickets-page', 'My Digital Pass');
            });
            document.getElementById('nav-profile').addEventListener('click', () => {
                showPage('profile-page', 'User Profile');
            });

            backButton.addEventListener('click', () => {
                currentRoute = null;
                showPage('route-selection-page', 'PSIT Bus Tracker'); // बदला गया
            });

            routeSearch.addEventListener('input', (e) => {
                renderRouteList(e.target.value);
            });

            window.addEventListener('resize', () => {
                if (document.getElementById('map-view-page').classList.contains('active') && currentRoute) {
                    renderMap(currentRoute);
                }
            });
        });