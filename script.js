class MacDesktop {
    constructor() {
        this.windows = [];
        this.activeWindow = null;
        this.windowIdCounter = 0;
        this.draggedWindow = null;
        this.dragOffset = { x: 0, y: 0 };
        this.init();
    }

    init() {
        this.setupDateTime();
        this.setupDesktopIcons();
        this.setupDock();
        this.setupContextMenu();
        this.setupSpotlight();
        this.setupWindowManagement();
        this.setupKeyboardShortcuts();
        
        // Update time every second
        setInterval(() => this.updateDateTime(), 1000);
    }

    setupDateTime() {
        this.updateDateTime();
    }

    updateDateTime() {
        const now = new Date();
        const options = { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        };
        const dateTimeString = now.toLocaleDateString('zh-CN', options);
        const dateTimeElement = document.getElementById('datetime');
        if (dateTimeElement) {
            dateTimeElement.textContent = dateTimeString;
        }
    }

    setupDesktopIcons() {
        const desktopIcons = document.querySelectorAll('.desktop-icon');
        desktopIcons.forEach(icon => {
            icon.addEventListener('dblclick', (e) => {
                e.preventDefault();
                const appName = icon.dataset.app;
                this.openApp(appName);
            });

            icon.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                this.showContextMenu(e.clientX, e.clientY);
            });
        });
    }

    setupDock() {
        const dockItems = document.querySelectorAll('.dock-item[data-app]');
        dockItems.forEach(item => {
            item.addEventListener('click', () => {
                const appName = item.dataset.app;
                const existingWindow = this.windows.find(w => w.app === appName);
                
                if (existingWindow) {
                    this.focusWindow(existingWindow);
                } else {
                    this.openApp(appName);
                }
            });

            item.addEventListener('mouseenter', () => {
                // Dock hover animation handled by CSS
            });
        });
    }

    setupContextMenu() {
        const contextMenu = document.getElementById('context-menu');
        
        document.addEventListener('click', (e) => {
            if (!contextMenu.contains(e.target)) {
                contextMenu.style.display = 'none';
            }
        });

        const contextMenuItems = contextMenu.querySelectorAll('.context-menu-item');
        contextMenuItems.forEach(item => {
            item.addEventListener('click', () => {
                this.handleContextMenuAction(item.textContent);
                contextMenu.style.display = 'none';
            });
        });
    }

    setupSpotlight() {
        const spotlightIcon = document.querySelector('.spotlight');
        const spotlightSearch = document.getElementById('spotlight-search');
        const spotlightInput = document.getElementById('spotlight-input');

        spotlightIcon.addEventListener('click', () => {
            spotlightSearch.style.display = 'block';
            spotlightInput.focus();
        });

        spotlightInput.addEventListener('input', (e) => {
            this.handleSpotlightSearch(e.target.value);
        });

        spotlightInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                spotlightSearch.style.display = 'none';
                spotlightInput.value = '';
            } else if (e.key === 'Enter') {
                this.executeSpotlightSearch(e.target.value);
                spotlightSearch.style.display = 'none';
                spotlightInput.value = '';
            }
        });

        // Close spotlight when clicking outside
        document.addEventListener('click', (e) => {
            if (!spotlightSearch.contains(e.target) && !spotlightIcon.contains(e.target)) {
                spotlightSearch.style.display = 'none';
            }
        });
    }

    setupWindowManagement() {
        const windowsContainer = document.getElementById('windows-container');
        
        windowsContainer.addEventListener('mousedown', (e) => {
            const window = e.target.closest('.window');
            if (window && e.target.closest('.window-header')) {
                this.startDragging(window, e);
            }
        });

        document.addEventListener('mousemove', (e) => {
            if (this.draggedWindow) {
                this.dragWindow(e);
            }
        });

        document.addEventListener('mouseup', () => {
            this.stopDragging();
        });
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Cmd + Space for Spotlight
            if ((e.metaKey || e.ctrlKey) && e.code === 'Space') {
                e.preventDefault();
                document.querySelector('.spotlight').click();
            }
            
            // Cmd + W to close active window
            if ((e.metaKey || e.ctrlKey) && e.key === 'w') {
                e.preventDefault();
                if (this.activeWindow) {
                    this.closeWindow(this.activeWindow);
                }
            }
            
            // Cmd + M to minimize active window
            if ((e.metaKey || e.ctrlKey) && e.key === 'm') {
                e.preventDefault();
                if (this.activeWindow) {
                    this.minimizeWindow(this.activeWindow);
                }
            }
        });
    }

    openApp(appName) {
        const window = this.createWindow(appName);
        this.windows.push(window);
        this.focusWindow(window);
        
        // Update dock item to show it's active
        const dockItem = document.querySelector(`.dock-item[data-app="${appName}"]`);
        if (dockItem) {
            dockItem.classList.add('active');
        }
    }

    createWindow(appName) {
        const windowsContainer = document.getElementById('windows-container');
        const windowId = `window-${this.windowIdCounter++}`;
        
        const windowElement = document.createElement('div');
        windowElement.className = 'window';
        windowElement.id = windowId;
        windowElement.style.left = `${100 + (this.windowIdCounter * 30) % 400}px`;
        windowElement.style.top = `${100 + (this.windowIdCounter * 30) % 300}px`;
        windowElement.style.width = '800px';
        windowElement.style.height = '600px';

        const appContent = this.getAppContent(appName);
        windowElement.innerHTML = `
            <div class="window-header">
                <div class="window-controls">
                    <div class="window-control close" onclick="macDesktop.closeWindow('${windowId}')"></div>
                    <div class="window-control minimize" onclick="macDesktop.minimizeWindow('${windowId}')"></div>
                    <div class="window-control maximize" onclick="macDesktop.maximizeWindow('${windowId}')"></div>
                </div>
                <div class="window-title">${this.getAppTitle(appName)}</div>
                <div style="width: 60px;"></div>
            </div>
            <div class="window-content">
                ${appContent}
            </div>
        `;

        windowsContainer.appendChild(windowElement);

        const windowObj = {
            id: windowId,
            app: appName,
            element: windowElement,
            isMinimized: false,
            isMaximized: false
        };

        // Setup app-specific functionality
        this.setupAppFunctionality(appName, windowElement);

        return windowObj;
    }

    getAppContent(appName) {
        switch (appName) {
            case 'finder':
                return `
                    <div class="finder-content">
                        <div class="finder-sidebar">
                            <div class="finder-item">
                                <i class="fas fa-star"></i>
                                <span>收藏</span>
                            </div>
                            <div class="finder-item">
                                <i class="fas fa-clock"></i>
                                <span>最近使用</span>
                            </div>
                            <div class="finder-item">
                                <i class="fas fa-desktop"></i>
                                <span>桌面</span>
                            </div>
                            <div class="finder-item">
                                <i class="fas fa-file"></i>
                                <span>文稿</span>
                            </div>
                            <div class="finder-item">
                                <i class="fas fa-download"></i>
                                <span>下载</span>
                            </div>
                        </div>
                        <div class="finder-main">
                            <h3>桌面</h3>
                            <div style="display: grid; grid-template-columns: repeat(auto-fill, 80px); gap: 15px; margin-top: 20px;">
                                <div class="finder-item" style="flex-direction: column; text-align: center;">
                                    <i class="fas fa-folder" style="font-size: 32px; margin-bottom: 5px;"></i>
                                    <span>文档</span>
                                </div>
                                <div class="finder-item" style="flex-direction: column; text-align: center;">
                                    <i class="fas fa-folder" style="font-size: 32px; margin-bottom: 5px;"></i>
                                    <span>图片</span>
                                </div>
                                <div class="finder-item" style="flex-direction: column; text-align: center;">
                                    <i class="fas fa-folder" style="font-size: 32px; margin-bottom: 5px;"></i>
                                    <span>音乐</span>
                                </div>
                                <div class="finder-item" style="flex-direction: column; text-align: center;">
                                    <i class="fas fa-folder" style="font-size: 32px; margin-bottom: 5px;"></i>
                                    <span>影片</span>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            case 'safari':
                return `
                    <div class="safari-content">
                        <div class="safari-toolbar">
                            <i class="fas fa-arrow-left" style="cursor: pointer; padding: 5px;"></i>
                            <i class="fas fa-arrow-right" style="cursor: pointer; padding: 5px;"></i>
                            <i class="fas fa-redo" style="cursor: pointer; padding: 5px;"></i>
                            <input type="text" class="safari-url" placeholder="输入网址或搜索词" value="https://www.apple.com">
                            <i class="fas fa-home" style="cursor: pointer; padding: 5px;"></i>
                        </div>
                        <div class="safari-viewport">
                            <h1>欢迎使用 Safari</h1>
                            <p>这是模拟的 Safari 浏览器界面。</p>
                            <p>您可以在地址栏中输入网址来"浏览"网页。</p>
                            <div style="margin-top: 30px;">
                                <h3>常用网站</h3>
                                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-top: 20px;">
                                    <div style="text-align: center; cursor: pointer;">
                                        <i class="fab fa-google" style="font-size: 48px; color: #4285f4;"></i>
                                        <p>Google</p>
                                    </div>
                                    <div style="text-align: center; cursor: pointer;">
                                        <i class="fab fa-youtube" style="font-size: 48px; color: #ff0000;"></i>
                                        <p>YouTube</p>
                                    </div>
                                    <div style="text-align: center; cursor: pointer;">
                                        <i class="fab fa-github" style="font-size: 48px; color: #333;"></i>
                                        <p>GitHub</p>
                                    </div>
                                    <div style="text-align: center; cursor: pointer;">
                                        <i class="fab fa-twitter" style="font-size: 48px; color: #1da1f2;"></i>
                                        <p>Twitter</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            case 'mail':
                return `
                    <div class="mail-content">
                        <div class="mail-sidebar">
                            <div class="finder-item">
                                <i class="fas fa-inbox"></i>
                                <span>收件箱</span>
                            </div>
                            <div class="finder-item">
                                <i class="fas fa-paper-plane"></i>
                                <span>已发送</span>
                            </div>
                            <div class="finder-item">
                                <i class="fas fa-file-alt"></i>
                                <span>草稿</span>
                            </div>
                            <div class="finder-item">
                                <i class="fas fa-trash"></i>
                                <span>垃圾邮件</span>
                            </div>
                        </div>
                        <div class="mail-list">
                            <div class="mail-item">
                                <div style="font-weight: bold;">Apple</div>
                                <div>欢迎使用 Mac 邮件</div>
                                <div style="font-size: 12px; color: #666;">今天 09:30</div>
                            </div>
                            <div class="mail-item">
                                <div style="font-weight: bold;">系统通知</div>
                                <div>您的系统已更新</div>
                                <div style="font-size: 12px; color: #666;">昨天 15:20</div>
                            </div>
                            <div class="mail-item">
                                <div style="font-weight: bold;">GitHub</div>
                                <div>您有新的 Pull Request</div>
                                <div style="font-size: 12px; color: #666;">昨天 11:45</div>
                            </div>
                        </div>
                        <div class="mail-viewer">
                            <h2>欢迎使用 Mac 邮件</h2>
                            <p style="margin-top: 20px;">发件人: Apple &lt;noreply@apple.com&gt;</p>
                            <p style="margin-top: 10px;">日期: 2024年1月1日 09:30</p>
                            <div style="margin-top: 30px; line-height: 1.6;">
                                <p>亲爱的用户，</p>
                                <p>欢迎使用 macOS 邮件应用！这是模拟的邮件界面，展示了基本的邮件功能。</p>
                                <p>您可以：</p>
                                <ul>
                                    <li>查看邮件列表</li>
                                    <li>阅读邮件内容</li>
                                    <li>撰写新邮件</li>
                                    <li>管理邮件文件夹</li>
                                </ul>
                                <p>祝您使用愉快！</p>
                                <p>Apple 团队</p>
                            </div>
                        </div>
                    </div>
                `;
            case 'calculator':
                return `
                    <div style="display: flex; flex-direction: column; height: 100%; max-width: 320px; margin: 0 auto;">
                        <div class="calculator-display" id="calc-display">0</div>
                        <div class="calculator-buttons">
                            <button class="calc-btn" onclick="macDesktop.calcInput('C')">C</button>
                            <button class="calc-btn" onclick="macDesktop.calcInput('±')">±</button>
                            <button class="calc-btn" onclick="macDesktop.calcInput('%')">%</button>
                            <button class="calc-btn" onclick="macDesktop.calcInput('/')">÷</button>
                            
                            <button class="calc-btn" onclick="macDesktop.calcInput('7')">7</button>
                            <button class="calc-btn" onclick="macDesktop.calcInput('8')">8</button>
                            <button class="calc-btn" onclick="macDesktop.calcInput('9')">9</button>
                            <button class="calc-btn" onclick="macDesktop.calcInput('*')">×</button>
                            
                            <button class="calc-btn" onclick="macDesktop.calcInput('4')">4</button>
                            <button class="calc-btn" onclick="macDesktop.calcInput('5')">5</button>
                            <button class="calc-btn" onclick="macDesktop.calcInput('6')">6</button>
                            <button class="calc-btn" onclick="macDesktop.calcInput('-')">−</button>
                            
                            <button class="calc-btn" onclick="macDesktop.calcInput('1')">1</button>
                            <button class="calc-btn" onclick="macDesktop.calcInput('2')">2</button>
                            <button class="calc-btn" onclick="macDesktop.calcInput('3')">3</button>
                            <button class="calc-btn" onclick="macDesktop.calcInput('+')">+</button>
                            
                            <button class="calc-btn" style="grid-column: span 2;" onclick="macDesktop.calcInput('0')">0</button>
                            <button class="calc-btn" onclick="macDesktop.calcInput('.')">.</button>
                            <button class="calc-btn equals" onclick="macDesktop.calcInput('=')">=</button>
                        </div>
                    </div>
                `;
            case 'notes':
                return `
                    <div style="height: 100%; display: flex; flex-direction: column;">
                        <div style="border-bottom: 1px solid #ddd; padding: 15px;">
                            <input type="text" placeholder="标题" style="font-size: 18px; font-weight: bold; border: none; outline: none; width: 100%;" value="新建备忘录">
                        </div>
                        <textarea placeholder="在这里输入内容..." style="flex: 1; border: none; outline: none; padding: 20px; font-size: 14px; line-height: 1.6; resize: none;"></textarea>
                    </div>
                `;
            case 'photos':
                return `
                    <div style="height: 100%; padding: 20px;">
                        <h2>照片图库</h2>
                        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 15px; margin-top: 20px;">
                            <div style="aspect-ratio: 1; background: linear-gradient(45deg, #ff6b6b, #ffd93d); border-radius: 8px; cursor: pointer;"></div>
                            <div style="aspect-ratio: 1; background: linear-gradient(45deg, #6bcf7f, #4a90e2); border-radius: 8px; cursor: pointer;"></div>
                            <div style="aspect-ratio: 1; background: linear-gradient(45deg, #a8e6cf, #dcedc1); border-radius: 8px; cursor: pointer;"></div>
                            <div style="aspect-ratio: 1; background: linear-gradient(45deg, #ff8b94, #ffd3b6); border-radius: 8px; cursor: pointer;"></div>
                            <div style="aspect-ratio: 1; background: linear-gradient(45deg, #a8dadc, #457b9d); border-radius: 8px; cursor: pointer;"></div>
                            <div style="aspect-ratio: 1; background: linear-gradient(45deg, #f1c40f, #e67e22); border-radius: 8px; cursor: pointer;"></div>
                        </div>
                    </div>
                `;
            default:
                return `<h2>${this.getAppTitle(appName)}</h2><p>这是 ${this.getAppTitle(appName)} 应用的模拟界面。</p>`;
        }
    }

    getAppTitle(appName) {
        const titles = {
            finder: 'Finder',
            safari: 'Safari',
            mail: 'Mail',
            calculator: '计算器',
            notes: '备忘录',
            photos: '照片'
        };
        return titles[appName] || appName;
    }

    setupAppFunctionality(appName, windowElement) {
        if (appName === 'calculator') {
            this.setupCalculator(windowElement);
        } else if (appName === 'safari') {
            this.setupSafari(windowElement);
        }
    }

    setupCalculator(windowElement) {
        // Calculator state is managed through the calcInput method
    }

    setupSafari(windowElement) {
        const urlInput = windowElement.querySelector('.safari-url');
        const viewport = windowElement.querySelector('.safari-viewport');
        
        if (urlInput) {
            urlInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    const url = e.target.value;
                    viewport.innerHTML = `
                        <h2>正在加载: ${url}</h2>
                        <p style="margin-top: 20px;">这是模拟的网页内容。</p>
                        <p>在实际的 Safari 中，这里会显示真实的网页内容。</p>
                        <div style="margin-top: 30px; padding: 20px; background: #f5f5f5; border-radius: 8px;">
                            <h3>网页信息</h3>
                            <p><strong>网址:</strong> ${url}</p>
                            <p><strong>加载时间:</strong> ${new Date().toLocaleTimeString()}</p>
                        </div>
                    `;
                }
            });
        }
    }

    focusWindow(windowObj) {
        // Remove focus from all windows
        this.windows.forEach(w => {
            w.element.classList.remove('focused');
        });
        
        // Add focus to selected window
        windowObj.element.classList.add('focused');
        this.activeWindow = windowObj;
        
        // Move window to top
        const windowsContainer = document.getElementById('windows-container');
        windowsContainer.appendChild(windowObj.element);
    }

    closeWindow(windowIdOrObj) {
        const windowObj = typeof windowIdOrObj === 'string' 
            ? this.windows.find(w => w.id === windowIdOrObj)
            : windowIdOrObj;
            
        if (windowObj) {
            // Remove from dock
            const dockItem = document.querySelector(`.dock-item[data-app="${windowObj.app}"]`);
            if (dockItem) {
                dockItem.classList.remove('active');
            }
            
            // Remove window
            windowObj.element.remove();
            this.windows = this.windows.filter(w => w.id !== windowObj.id);
            
            if (this.activeWindow === windowObj) {
                this.activeWindow = this.windows.length > 0 ? this.windows[this.windows.length - 1] : null;
                if (this.activeWindow) {
                    this.focusWindow(this.activeWindow);
                }
            }
        }
    }

    minimizeWindow(windowIdOrObj) {
        const windowObj = typeof windowIdOrObj === 'string' 
            ? this.windows.find(w => w.id === windowIdOrObj)
            : windowIdOrObj;
            
        if (windowObj && !windowObj.isMinimized) {
            windowObj.isMinimized = true;
            windowObj.element.style.display = 'none';
            
            // Show minimized indicator in dock (would need additional UI)
            const dockItem = document.querySelector(`.dock-item[data-app="${windowObj.app}"]`);
            if (dockItem) {
                dockItem.style.opacity = '0.6';
            }
        }
    }

    maximizeWindow(windowIdOrObj) {
        const windowObj = typeof windowIdOrObj === 'string' 
            ? this.windows.find(w => w.id === windowIdOrObj)
            : windowIdOrObj;
            
        if (windowObj) {
            if (windowObj.isMaximized) {
                // Restore original size
                windowObj.element.style.width = '800px';
                windowObj.element.style.height = '600px';
                windowObj.element.style.left = '100px';
                windowObj.element.style.top = '100px';
                windowObj.isMaximized = false;
            } else {
                // Maximize
                windowObj.element.style.width = 'calc(100vw - 40px)';
                windowObj.element.style.height = 'calc(100vh - 148px)';
                windowObj.element.style.left = '20px';
                windowObj.element.style.top = '28px';
                windowObj.isMaximized = true;
            }
        }
    }

    startDragging(windowElement, e) {
        this.draggedWindow = this.windows.find(w => w.element === windowElement);
        if (this.draggedWindow) {
            const rect = windowElement.getBoundingClientRect();
            this.dragOffset.x = e.clientX - rect.left;
            this.dragOffset.y = e.clientY - rect.top;
            this.focusWindow(this.draggedWindow);
        }
    }

    dragWindow(e) {
        if (this.draggedWindow && !this.draggedWindow.isMaximized) {
            const x = e.clientX - this.dragOffset.x;
            const y = e.clientY - this.dragOffset.y;
            
            // Keep window within bounds
            const maxX = window.innerWidth - this.draggedWindow.element.offsetWidth;
            const maxY = window.innerHeight - this.draggedWindow.element.offsetHeight - 80; // Account for dock
            
            this.draggedWindow.element.style.left = `${Math.max(0, Math.min(x, maxX))}px`;
            this.draggedWindow.element.style.top = `${Math.max(28, Math.min(y, maxY))}px`;
        }
    }

    stopDragging() {
        this.draggedWindow = null;
    }

    showContextMenu(x, y) {
        const contextMenu = document.getElementById('context-menu');
        contextMenu.style.left = `${x}px`;
        contextMenu.style.top = `${y}px`;
        contextMenu.style.display = 'block';
    }

    handleContextMenuAction(action) {
        switch (action) {
            case '新建文件夹':
                console.log('创建新文件夹');
                break;
            case '获取信息':
                console.log('显示信息');
                break;
            case '复制':
                console.log('复制');
                break;
            case '粘贴':
                console.log('粘贴');
                break;
            case '清理废纸篓':
                console.log('清理垃圾篓');
                break;
        }
    }

    handleSpotlightSearch(query) {
        // Implement spotlight search functionality
        console.log('搜索:', query);
    }

    executeSpotlightSearch(query) {
        if (query.trim()) {
            // Try to open matching app
            const apps = ['finder', 'safari', 'mail', 'calculator', 'notes', 'photos'];
            const matchedApp = apps.find(app => 
                this.getAppTitle(app).toLowerCase().includes(query.toLowerCase())
            );
            
            if (matchedApp) {
                this.openApp(matchedApp);
            }
        }
    }

    // Calculator functionality
    calcInput(value) {
        const display = document.getElementById('calc-display');
        if (!display) return;
        
        let current = display.textContent;
        
        if (value === 'C') {
            display.textContent = '0';
        } else if (value === '=') {
            try {
                // Simple evaluation (in production, use a proper math parser)
                const result = eval(current.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-'));
                display.textContent = result.toString();
            } catch (e) {
                display.textContent = 'Error';
            }
        } else if (value === '±') {
            if (current !== '0') {
                display.textContent = current.startsWith('-') ? current.substring(1) : '-' + current;
            }
        } else if (value === '%') {
            display.textContent = (parseFloat(current) / 100).toString();
        } else {
            if (current === '0' && !isNaN(value)) {
                display.textContent = value;
            } else {
                display.textContent += value;
            }
        }
    }
}

// Initialize the desktop when DOM is loaded
let macDesktop;
document.addEventListener('DOMContentLoaded', () => {
    macDesktop = new MacDesktop();
});