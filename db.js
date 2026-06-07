const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');

class Database {
  constructor() {
    this.db = null;
  }

  init() {
    const dbPath = path.join(__dirname, 'campus_device.db');
    this.db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Error membuka database:', err.message);
      } else {
        console.log('📊 Database SQLite terhubung');
        this.createTables();
      }
    });
  }

  createTables() {
    // Tabel admin
    this.db.run(`
      CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) console.error('Error creating admins table:', err);
      else console.log('✅ Admins table created');
    });

    // Tabel devices
    this.db.run(`
      CREATE TABLE IF NOT EXISTS devices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nama TEXT NOT NULL,
        icon TEXT NOT NULL,
        stok INTEGER DEFAULT 0,
        total_stok INTEGER DEFAULT 0,
        deskripsi TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err) console.error('Error creating devices table:', err);
      else console.log('✅ Devices table created');
    });

    // Tabel peminjaman
    this.db.run(`
      CREATE TABLE IF NOT EXISTS peminjaman (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nama_peminjam TEXT NOT NULL,
        kelas TEXT NOT NULL,
        jurusan TEXT NOT NULL,
        device_id INTEGER NOT NULL,
        device_nama TEXT NOT NULL,
        tanggal_pinjam DATETIME DEFAULT CURRENT_TIMESTAMP,
        tanggal_kembali DATETIME NULL,
        status TEXT DEFAULT 'Dipinjam',
        kondisi TEXT DEFAULT NULL,
        catatan TEXT DEFAULT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (device_id) REFERENCES devices (id)
      )
    `, (err) => {
      if (err) console.error('Error creating peminjaman table:', err);
      else {
        console.log('✅ Peminjaman table created');
        // Seed data setelah tabel dibuat
        setTimeout(() => this.seedInitialData(), 1000);
      }
    });

    console.log('✅ Tabel database berhasil dibuat');
  }

  async seedInitialData() {
    try {
      // Cek apakah sudah ada admin
      this.db.get('SELECT COUNT(*) as count FROM admins', async (err, row) => {
        if (err) {
          console.error('Error checking admin:', err);
          return;
        }

        if (row.count === 0) {
          // Buat admin default
          const hashedPassword = await bcrypt.hash('admin123', 10);
          this.db.run(
            'INSERT INTO admins (username, password) VALUES (?, ?)',
            ['admin', hashedPassword],
            (err) => {
              if (err) {
                console.error('Error creating admin:', err);
              } else {
                console.log('👤 Admin default dibuat (username: admin, password: admin123)');
              }
            }
          );
        }
      });

      // Cek apakah sudah ada devices
      this.db.get('SELECT COUNT(*) as count FROM devices', (err, row) => {
        if (err) {
          console.error('Error checking devices:', err);
          return;
        }

        if (row.count === 0) {
          // Seed initial devices
          const initialDevices = [
            {
              nama: 'Infocus',
              icon: 'bi-projector',
              stok: 3,
              total_stok: 3,
              deskripsi: 'Proyektor untuk presentasi dan pembelajaran'
            },
            {
              nama: 'Kamera',
              icon: 'bi-camera',
              stok: 2,
              total_stok: 2,
              deskripsi: 'Kamera digital untuk dokumentasi kegiatan'
            },
            {
              nama: 'Kabel HDMI',
              icon: 'bi-hdd-network',
              stok: 5,
              total_stok: 5,
              deskripsi: 'Kabel HDMI untuk koneksi display'
            },
            {
              nama: 'Spidol',
              icon: 'bi-pen',
              stok: 10,
              total_stok: 10,
              deskripsi: 'Spidol whiteboard untuk presentasi'
            },
            {
              nama: 'Kabel Sambung',
              icon: 'bi-usb-symbol',
              stok: 7,
              total_stok: 7,
              deskripsi: 'Kabel extension untuk kebutuhan elektronik'
            }
          ];

          const stmt = this.db.prepare(
            'INSERT INTO devices (nama, icon, stok, total_stok, deskripsi) VALUES (?, ?, ?, ?, ?)'
          );

          initialDevices.forEach(device => {
            stmt.run([device.nama, device.icon, device.stok, device.total_stok, device.deskripsi]);
          });

          stmt.finalize((err) => {
            if (err) {
              console.error('Error seeding devices:', err);
            } else {
              console.log('📱 Device default berhasil ditambahkan');
            }
          });
        }
      });
    } catch (error) {
      console.error('Error seeding initial data:', error);
    }
  }

  getDB() {
    return this.db;
  }

  close() {
    if (this.db) {
      this.db.close((err) => {
        if (err) {
          console.error('Error closing database:', err);
        } else {
          console.log('Database connection closed');
        }
      });
    }
  }
}

module.exports = new Database();