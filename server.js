const express = require("express");
const bodyParser = require("body-parser");
const { Sequelize, DataTypes, Op } = require("sequelize"); // 📌 Ajout de Op pour la recherche
const path = require('path');
const multer = require("multer");

const app = express();
const port = 3000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname)));

// Connexion à SQLite (fichier local)
const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: "livres.sqlite"
});

// Définition du modèle Livre
const Livre = sequelize.define("Livre", {
  titre: {
    type: DataTypes.STRING,
    allowNull: false
  },
  auteur: {
    type: DataTypes.STRING,
    allowNull: false
  },
  isbn: {
    type: DataTypes.STRING,
    allowNull: true
  },
  genre: {
    type: DataTypes.STRING,
    allowNull: true
  },
  anneePublication: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  image: {  
    type: DataTypes.STRING, // URL ou chemin de l'image
    allowNull: true
  }
}, {
  timestamps: false
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/"); // dossier où on stockera les images
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname); // nom unique
  }
});

const upload = multer({ storage: storage });

/**
 * ➕ Ajouter un livre
 */
// ➕ Ajouter un livre avec image
app.post("/livres", upload.single("image"), async (req, res) => {
  try {
    const { titre, auteur, isbn, genre, anneePublication, description } = req.body;
    if (!titre || !auteur) {
      return res.status(400).json({ message: "Titre et auteur sont requis." });
    }

    const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

    const nouveauLivre = await Livre.create({
      titre,
      auteur,
      isbn,
      genre,
      anneePublication,
      description,
      image: imagePath
    });

    res.status(201).json(nouveauLivre);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


app.use("/uploads", express.static("uploads"));


/**
 * 📋 Afficher tous les livres
 */
app.get("/livres", async (req, res) => {
  try {
    const livres = await Livre.findAll();
    res.json(livres);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 🔎 Rechercher un livre par titre
 */
app.get("/livres/recherche", async (req, res) => {
  
  const titre = (req.query.titre || "").trim();  // récupère le paramètre envoyé
  if (!titre) {
    return res.status(400).json({ message: "Veuillez fournir un titre pour la recherche." });
  }

  const livres = await Livre.findAll({
    where: {
      [Op.or]: [
        { titre: { [Op.like]: `%${titre}%` } },
        { auteur: { [Op.like]: `%${titre}%` } }
      ]
    }
  });

  res.json(livres);
});


/**
 * ✏️ Modifier un livre
 */
// ✏️ Modifier un livre
app.put("/livres/:id", upload.single("image"), async (req, res) => {
  try {
    const { id } = req.params;
    const livre = await Livre.findByPk(id);
    if (!livre) {
      return res.status(404).json({ message: "Livre non trouvé." });
    }

    // Récupère l’image si uploadée
    const imagePath = req.file ? `/uploads/${req.file.filename}` : livre.image;

    await livre.update({
      ...req.body,
      image: imagePath
    });

    res.json(livre);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


/**
 * ❌ Supprimer un livre
 */
app.delete("/livres/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const livre = await Livre.findByPk(id);
    if (!livre) {
      return res.status(404).json({ message: "Livre non trouvé." });
    }
    await livre.destroy();
    res.json({ message: "Livre supprimé avec succès" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Synchronisation avec la base et lancement serveur
sequelize.sync({ alter: true }).then(() => {
  console.log("📚 Base de données mise à jour !");
  app.listen(port, () => {
    console.log(`🚀 Serveur lancé sur http://localhost:${port}`);
  });
});
