/**
 * How far flat pieces stand from the body before they are sewn, metres.
 *
 * @reference maria-korosteleva/GarmentCode `d449629979` (MIT),
 *   `assets/garment_programs`: the places of its panels.
 */
export const GARMENT_STAND = {
  /** Torso pieces before and behind the chest (`bodice.py`, `BodiceHalf`). */
  bodice: { front: 0.3, back: -0.25 },

  /** Pieces hung from the waist (`pants.py`, `skirt_paneled.py`). */
  bottoms: { front: 0.25, back: -0.2 },

  /** Sleeve halves before and behind the arm (`sleeves.py`, `Sleeve`). */
  sleeve: { front: 0.15, back: -0.15 },

  /** A band round the neck before and behind it (`collars.py`, `Turtle`). */
  collar: { front: 0.1, back: -0.1 },

  /**
   * A lapel before the front it is sewn to (`collars.py`, `SimpleLapel`), and
   * whatever else lies on a front.
   */
  lapel: 0.35,

  /** The bag of a pocket behind such a piece, clear of it and of the body. */
  bag: { bodice: 0.28, bottoms: { front: 0.23, back: -0.18 } },

  /** A hood above the shoulders (`collars.py`, `Hood2Panels`). */
  hood: 0.1,

  /** A cuff beyond its sleeve (`sleeves.py`, `place_by_interface`). */
  cuff: 0.02,

  /** A piece beside the middle of the body (`pants.py`, `PantPanel`). */
  middle: 0.005,
} as const;
