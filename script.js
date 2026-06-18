// Mengarah ke server jembatan backend Node.js kita
const API_BASE_URL = window.location.origin;

let songs = [];
let currentSongIndex = 0;
let isPlaying = false;
let favoriteSongs = [];

// Data dummy statis pelengkap tampilan
const dummyAlbums = [
    { title: "Mata Hati", artist: "Iwan Fals", songsCount: 10, cover: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300" },
    { title: "Bintang di Surga", artist: "Noah", songsCount: 8, cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300" },
    { title: "Manusia", artist: "Tulus", songsCount: 12, cover: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=300" }
];
const dummyArtists = [
    { name: "Tulus", songsCount: 45, img: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300" },
    { name: "Sheila on 7", songsCount: 68, img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300" }
];
const dummyPlaylists = [
    { title: "Senja Akustik", desc: "Teman santai sore hari.", cover: "https://images.unsplash.com/photo-1484755560693-a4074577af3a?w=300" },
    { title: "Semangat Pagi", desc: "Mood booster aktivitasmu.", cover: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=300" }
];

// DOM Target Element
const audio = document.getElementById("main-audio");
const playPauseBtn = document.getElementById("btn-play-pause");
const prevBtn = document.getElementById("btn-prev");
const nextBtn = document.getElementById("btn-next");
const progressBar = document.getElementById("progress-bar");
const currentTimeEl = document.getElementById("current-time");
const totalDurationEl = document.getElementById("total-duration");
const volumeBar = document.getElementById("volume-bar");
const volumeIcon = document.getElementById("volume-icon");

const playerCover = document.getElementById("player-cover");
const playerTitle = document.getElementById("player-title");
const playerArtist = document.getElementById("player-artist");
const playerFavBtn = document.getElementById("player-fav-btn");

document.addEventListener("DOMContentLoaded", () => {
    setupNavigation();
    setupPlayerListeners();
    setupSearchEngine();
    
    // Tarikan data rekomendasi awal pas pertama buka web
    fetchMusicFromBackend("Top Hits Indonesia");
    
    // Render data dummy pelengkap layout
    renderStaticLayouts();

    document.getElementById("hero-play-btn").addEventListener("click", () => {
        if(songs.length > 0) loadAndPlaySong(songs[0].id);
    });
});

function renderStaticLayouts() {
    const albumGrid1 = document.getElementById("popular-albums-grid");
    const albumGrid2 = document.getElementById("all-albums-grid");
    const playlistGrid1 = document.getElementById("recommended-playlists-grid");
    const playlistGrid2 = document.getElementById("all-playlists-grid");
    const artistGrid = document.getElementById("all-artists-grid");

    const albumHTML = dummyAlbums.map(al => `
        <div class="card">
            <div class="card-img-container"><img src="${al.cover}"></div>
            <div class="card-title">${al.title}</div>
            <div class="card-subtitle">${al.artist} • ${al.songsCount} Lagu</div>
        </div>
    `).join('');

    const playlistHTML = dummyPlaylists.map(pl => `
        <div class="card">
            <div class="card-img-container"><img src="${pl.cover}"></div>
            <div class="card-title">${pl.title}</div>
            <div class="card-subtitle">${pl.desc}</div>
        </div>
    `).join('');

    if(albumGrid1) albumGrid1.innerHTML = albumHTML;
    if(albumGrid2) albumGrid2.innerHTML = albumHTML;
    if(playlistGrid1) playlistGrid1.innerHTML = playlistHTML;
    if(playlistGrid2) playlistGrid2.innerHTML = playlistHTML;
    if(artistGrid) {
        artistGrid.innerHTML = dummyArtists.map(ar => `
            <div class="card">
                <div class="card-img-container" style="border-radius: 50%;"><img src="${ar.img}"></div>
                <div class="card-title" style="text-align:center;">${ar.name}</div>
                <div class="card-subtitle" style="text-align:center;">${ar.songsCount} Track</div>
            </div>
        `).join('');
    }
}

// ==================== CORE API FETCH PENCARIAN ====================
async function fetchMusicFromBackend(query) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/search?q=${encodeURIComponent(query)}`);
        if (!response.ok) throw new Error("Gagal fetch API");
        const data = await response.json();
        
        if(data && data.length > 0) {
            songs = data;
            renderSongsGrid(songs.slice(0, 6), "latest-songs-grid");
            renderSongsGrid(songs, "all-songs-grid");
        }
    } catch (err) {
        console.error("Error mengambil data dari backend:", err);
    }
}

function renderSongsGrid(data, targetId) {
    const container = document.getElementById(targetId);
    if (!container) return;
    
    container.innerHTML = data.map(song => {
        const isFav = favoriteSongs.some(s => s.id === song.id) ? 'fas active-fav' : 'far';
        return `
            <div class="card" onclick="loadAndPlaySong('${song.id}')">
                <div class="card-img-container">
                    <img src="${song.cover}" alt="${song.title}" loading="lazy">
                    <button class="play-btn-hover"><i class="fas fa-play"></i></button>
                </div>
                <div class="card-title">${song.title}</div>
                <div class="card-subtitle">${song.artist}</div>
                <div class="card-actions" onclick="event.stopPropagation()">
                    <button onclick="toggleFavorite('${song.id}', this)"><i class="${isFav} fa-heart"></i></button>
                    <div class="meta-info">${song.duration} | MP3</div>
                    <button onclick="downloadMusic('${song.id}')"><i class="fas fa-download"></i></button>
                </div>
            </div>
        `;
    }).join('');
}

function setupSearchEngine() {
    const searchInput = document.getElementById("search-input");
    let debounceTimer;

    searchInput.addEventListener("input", (e) => {
        const query = e.target.value.trim();
        clearTimeout(debounceTimer);

        if(query.length > 1) {
            debounceTimer = setTimeout(() => {
                document.getElementById("search-results-title").textContent = `Hasil untuk: "${query}"`;
                document.getElementById("home-grid-title").textContent = `Hasil Pencarian Terkini`;
                document.querySelector('[data-target="lagu"]').click();
                fetchMusicFromBackend(query);
            }, 600);
        }
    });
}

// ==================== CONTROLLER AUDIO PLAYER ====================
function loadSong(index) {
    if(index < 0 || index >= songs.length) return;
    currentSongIndex = index;
    const song = songs[currentSongIndex];

    // Mengarahkan player src ke API stream jembatan backend kita
    audio.src = `${API_BASE_URL}/api/stream?id=${song.id}`;
    playerTitle.textContent = song.title;
    playerArtist.textContent = song.artist;
    playerCover.src = song.cover;

    const isFav = favoriteSongs.some(s => s.id === song.id);
    playerFavBtn.innerHTML = isFav ? `<i class="fas active-fav fa-heart"></i>` : `<i class="far fa-heart"></i>`;
}

function loadAndPlaySong(id) {
    const index = songs.findIndex(s => s.id === id);
    if(index !== -1) {
        loadSong(index);
        playSong();
    }
}

function playSong() {
    isPlaying = true;
    playPauseBtn.innerHTML = `<i class="fas fa-pause"></i>`;
    audio.play().catch(e => console.log("Menunggu interaksi user untuk memainkan audio."));
}

function pauseSong() {
    isPlaying = false;
    playPauseBtn.innerHTML = `<i class="fas fa-play"></i>`;
    audio.pause();
}

function setupPlayerListeners() {
    playPauseBtn.addEventListener("click", () => isPlaying ? pauseSong() : playSong());

    nextBtn.addEventListener("click", () => {
        if(songs.length === 0) return;
        currentSongIndex = (currentSongIndex + 1) % songs.length;
        loadSong(currentSongIndex);
        playSong();
    });

    prevBtn.addEventListener("click", () => {
        if(songs.length === 0) return;
        currentSongIndex = (currentSongIndex - 1 + songs.length) % songs.length;
        loadSong(currentSongIndex);
        playSong();
    });

    audio.addEventListener("timeupdate", () => {
        if(audio.duration) {
            const pct = (audio.currentTime / audio.duration) * 100;
            progressBar.value = pct;
            
            let cMin = Math.floor(audio.currentTime / 60);
            let cSec = Math.floor(audio.currentTime % 60);
            currentTimeEl.textContent = `${cMin}:${cSec < 10 ? '0' + cSec : cSec}`;
        }
    });

    audio.addEventListener("loadedmetadata", () => {
        let dMin = Math.floor(audio.duration / 60);
        let dSec = Math.floor(audio.duration % 60);
        totalDurationEl.textContent = `${dMin}:${dSec < 10 ? '0' + dSec : dSec}`;
    });

    progressBar.addEventListener("input", () => {
        if(audio.duration) audio.currentTime = (progressBar.value / 100) * audio.duration;
    });

    volumeBar.addEventListener("input", () => {
        audio.volume = volumeBar.value / 100;
        volumeIcon.className = audio.volume === 0 ? "fas fa-volume-mute" : (audio.volume < 0.5 ? "fas fa-volume-down" : "fas fa-volume-up");
    });

    audio.addEventListener("ended", () => nextBtn.click());
}

// ==================== FITUR DOWNLOAD & FAVORIT ====================
async function downloadMusic(id) {
    const targetSong = songs.find(s => s.id === id);
    if (!targetSong) return;

    const toast = document.getElementById("download-toast");
    const toastIcon = document.getElementById("toast-icon");
    const toastText = document.getElementById("toast-text");

    toast.classList.remove("hidden");
    toast.style.opacity = "1";
    toastIcon.className = "fas fa-spinner fa-spin";
    toastText.textContent = `Sedang mengunduh "${targetSong.title}" via server...`;

    try {
        const res = await fetch(`${API_BASE_URL}/api/stream?id=${id}`);
        if(!res.ok) throw new Error("Gagal mengambil stream audio");
        
        const blob = await res.blob();
        const bUrl = URL.createObjectURL(blob);

        const a = document.createElement("a");
        a.href = bUrl;
        a.download = `${targetSong.title} - ${targetSong.artist}.mp3`;
        document.body.appendChild(a);
        a.click();
        
        document.body.removeChild(a);
        URL.revokeObjectURL(bUrl);

        toastIcon.className = "fas fa-check-circle";
        toastText.textContent = "Sukses mengunduh lagu!";
    } catch (err) {
        console.error(err);
        toastIcon.className = "fas fa-times-circle";
        toastText.textContent = "Gagal mengunduh musik.";
    }

    setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => toast.classList.add("hidden"), 300);
    }, 3000);
}

function toggleFavorite(id, element) {
    const target = songs.find(s => s.id === id) || favoriteSongs.find(s => s.id === id);
    if (!target) return;

    const idx = favoriteSongs.findIndex(s => s.id === id);
    const icon = element.querySelector("i") || element;

    if (idx !== -1) {
        favoriteSongs.splice(idx, 1);
        icon.className = "far fa-heart";
    } else {
        favoriteSongs.push(target);
        icon.className = "fas active-fav fa-heart";
    }

    const favContainer = document.getElementById("favorite-songs-grid");
    if(favoriteSongs.length === 0) {
        favContainer.innerHTML = `<p style="color: var(--text-muted);">Belum ada lagu yang kamu sukai.</p>`;
    } else {
        renderSongsGrid(favoriteSongs, "favorite-songs-grid");
    }
}

function setupNavigation() {
    const navItems = document.querySelectorAll(".nav-item");
    const sections = document.querySelectorAll(".content-section");

    navItems.forEach(item => {
        item.addEventListener("click", (e) => {
            e.preventDefault();
            const target = item.getAttribute("data-target");
            if (!target) return;

            navItems.forEach(i => i.classList.remove("active"));
            sections.forEach(s => s.classList.add("hidden"));

            const matchNav = document.querySelector(`.nav-menu [data-target="${target}"]`);
            if(matchNav) matchNav.classList.add("active");
            
            const targetSec = document.getElementById(target);
            if(targetSec) targetSec.classList.remove("hidden");
        });
    });
}