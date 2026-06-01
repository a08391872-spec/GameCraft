const express = require('express');
const multer = require('multer');
const unzipper = require('unzipper');
const path = require('path');
const fs = require('fs');

const app = express();
const upload = multer({ dest: 'uploads/' });

if (!fs.existsSync('./games')) fs.mkdirSync('./games');
if (!fs.existsSync('./uploads')) fs.mkdirSync('./uploads');

app.use('/games', express.static(path.join(__dirname, 'games')));

// ГЛАВНАЯ СТРАНИЦА (Ультра-современный интерфейс)
app.get('/', (req, res) => {
    const games = fs.readdirSync('./games').filter(file => 
        fs.statSync(path.join('./games', file)).isDirectory()
    );

    let gamesListHtml = games.map(game => `
        <div class="group relative bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden hover:border-emerald-500 transition-all duration-300 hover:shadow-[0_0_30px_rgba(16,185,129,0.15)] flex flex-col justify-between p-6">
            <div class="absolute inset-0 bg-gradient-to-t from-emerald-950/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div class="relative z-10">
                <div class="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">🕹️</div>
                <h3 class="text-xl font-bold text-zinc-100 mb-2 truncate">${game.replace(/-/g, ' ')}</h3>
                <p class="text-sm text-zinc-400">HTML5 Web Game</p>
            </div>
            <div class="relative z-10 mt-6">
                <a href="/play/${game}" class="w-full inline-flex items-center justify-center bg-zinc-800 hover:bg-emerald-500 text-zinc-100 hover:text-black font-semibold py-3 px-4 rounded-xl transition-all duration-200 gap-2">
                    <span>Запустить</span>
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                </a>
            </div>
        </div>
    `).join('');

    if (games.length === 0) {
        gamesListHtml = `
            <div class="col-span-full text-center py-12 border-2 border-dashed border-zinc-800 rounded-2xl">
                <p class="text-zinc-500 text-lg">Здесь пока пусто. Стань первым разработчиком!</p>
            </div>
        `;
    }

    res.send(`
    <!DOCTYPE html>
    <html lang="ru">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>ArcadeHub | Свободный Хостинг HTML5 Игр</title>
        <!-- Tailwind CSS для крутого дизайна -->
        <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
        <style>
            body { background-color: #09090b; }
            .glow-text { text-shadow: 0 0 20px rgba(16,185,129,0.4); }
        </style>
    </head>
    <body class="text-zinc-200 font-sans antialiased selection:bg-emerald-500 selection:text-black">
        
        <!-- Декоративные светящиеся сферы на фоне -->
        <div class="fixed top-0 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div class="fixed bottom-10 right-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div class="max-w-6xl mx-auto px-4 py-12 relative z-10">
            <!-- Шапка -->
            <header class="text-center mb-16">
                <div class="inline-flex items-center gap-2 px-3 py-1 border border-emerald-500/30 rounded-full bg-emerald-500/5 text-emerald-400 text-xs font-medium tracking-wider uppercase mb-4 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
                    🚀 Открытая Web3 Платформа
                </div>
                <h1 class="text-4xl md:text-6xl font-black tracking-tight text-white mb-4">
                    ARCADE<span class="text-emerald-500 glow-text">HUB</span>
                </h1>
                <p class="text-zinc-400 text-lg max-w-xl mx-auto">
                    Публикуй свои инди-шедевры бесплатно за секунды. Без регистрации, цензуры и лишнего кода.
                </p>
            </header>

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <!-- Панель загрузки -->
                <div class="lg:col-span-1">
                    <div class="bg-zinc-900/80 backdrop-blur-md border border-zinc-800 p-6 rounded-2xl sticky top-6">
                        <h2 class="text-xl font-bold text-white mb-6 flex items-center gap-2">
                            <span class="text-emerald-500">✦</span> Загрузить игру
                        </h2>
                        
                        <form action="/upload" method="POST" enctype="multipart/form-data" id="uploadForm" class="space-y-5">
                            <div>
                                <label class="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">Название игры</label>
                                <input type="text" name="title" placeholder="Например: Cyber Race 2026" required
                                    class="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all">
                            </div>

                            <div>
                                <label class="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">Файл игры (.ZIP)</label>
                                <div id="dropZone" class="border-2 border-dashed border-zinc-800 hover:border-emerald-500/50 rounded-xl p-6 text-center cursor-pointer transition-all bg-zinc-950/50 group">
                                    <input type="file" name="gameZip" accept=".zip" required id="fileInput" class="hidden">
                                    <div class="text-3xl mb-2 group-hover:scale-110 transition-transform">📦</div>
                                    <p class="text-sm text-zinc-300 font-medium id="fileName">Перетащите ZIP архив сюда</p>
                                    <p class="text-xs text-zinc-500 mt-1">Внутри должен быть index.html</p>
                                </div>
                            </div>

                            <button type="submit" class="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-bold py-4 px-6 rounded-xl transition-all shadow-[0_4px_20px_rgba(16,185,129,0.2)] hover:shadow-[0_4px_25px_rgba(16,185,129,0.4)] cursor-pointer">
                                Опубликовать в сеть
                            </button>
                        </form>
                    </div>
                </div>

                <!-- Сетка игр -->
                <div class="lg:col-span-2">
                    <h2 class="text-2xl font-black text-white mb-6 flex items-center gap-2">
                        🔥 Последние релизы
                    </h2>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        ${gamesListHtml}
                    </div>
                </div>
            </div>
        </div>

        <!-- Скрипт для интерактивной зоны загрузки -->
        <script>
            const dropZone = document.getElementById('dropZone');
            const fileInput = document.getElementById('fileInput');
            const fileName = document.getElementById('fileName');

            dropZone.addEventListener('click', () => fileInput.click());
            dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('border-emerald-500'); });
            dropZone.addEventListener('dragleave', () => dropZone.classList.remove('border-emerald-500'));
            dropZone.addEventListener('drop', (e) => {
                e.preventDefault();
                dropZone.classList.remove('border-emerald-500');
                if(e.dataTransfer.files.length) {
                    fileInput.files = e.dataTransfer.files;
                    updateLabel();
                }
            });
            fileInput.addEventListener('change', updateLabel);
            function updateLabel() {
                if(fileInput.files.length) fileName.textContent = fileInput.files[0].name;
            }
        </script>
    </body>
    </html>
    `);
});

// ОБРАБОТЧИК ЗАГРУЗКИ АРХИВА
app.post('/upload', upload.single('gameZip'), (req, res) => {
    if (!req.file || !req.body.title) {
        return res.status(400).send('Заполните все поля.');
    }

    const gameFolder = req.body.title
        .toLowerCase()
        .replace(/[^a-z0-9а-яё\s-]/g, '')
        .replace(/\s+/g, '-');

    const targetDir = path.join(__dirname, 'games', gameFolder);

    fs.createReadStream(req.file.path)
        .pipe(unzipper.Extract({ path: targetDir }))
        .on('close', () => {
            fs.unlinkSync(req.file.path);
            res.send('<script>alert("Шедевр успешно опубликован!"); window.location.href="/";</script>');
        })
        .on('error', (err) => {
            res.status(500).send('Ошибка архива: ' + err.message);
        });
});

// СТРАНИЦА ИГРЫ (Экран со стильной рамкой)
app.get('/play/:gameName', (req, res) => {
    const game = req.params.gameName;
    
    res.send(`
    <!DOCTYPE html>
    <html lang="ru">
    <head>
        <meta charset="UTF-8">
        <title>Играть в ${game.replace(/-/g, ' ')}</title>
        <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
    </head>
    <body class="bg-zinc-950 text-white h-screen flex flex-col overflow-hidden">
        
        <!-- Панель управления -->
        <div class="bg-zinc-900 border-b border-zinc-800 px-6 py-4 flex justify-between items-center shadow-lg">
            <a href="/" class="flex items-center gap-2 text-zinc-400 hover:text-emerald-400 transition-colors font-medium text-sm">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                Вернуться в лобби
            </a>
            <div class="flex items-center gap-3">
                <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span class="text-sm font-bold tracking-wide uppercase text-zinc-200">${game.replace(/-/g, ' ')}</span>
            </div>
            <div class="w-24"></div> <!-- Спейсер для баланса -->
        </div>

        <!-- Фрейм с игрой -->
        <div class="flex-grow bg-black flex items-center justify-center p-4">
            <div class="w-full h-full max-w-5xl max-h-[80vh] bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-800 shadow-2xl shadow-emerald-500/5">
                <iframe src="/games/${game}/index.html" class="w-full h-full border-0" sandbox="allow-scripts allow-same-origin"></iframe>
            </div>
        </div>

    </body>
    </html>
    `);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на порту ${PORT}`);
});