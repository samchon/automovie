/**
 * How far flat pieces stand from the body before they are sewn, metres, as
 * GarmentCode's `assets/garment_programs` place them.
 */
export const GARMENT_STAND = {
  /** Torso pieces before and behind the chest (`bodice.py`, `BodiceHalf`). */
  bodice: { front: 0.3, back: -0.25 },

  /** Pieces hung from the waist (`pants.py`, `skirt_paneled.py`). */
  bottoms: { front: 0.25, back: -0.2 },

  /** Sleeve halves before and behind the arm (`sleeves.py`, `Sleeve`). */
  sleeve: { front: 0.15, back: -0.15 },

  /** A cuff beyond its sleeve (`sleeves.py`, `place_by_interface`). */
  cuff: 0.02,

  /** A piece beside the middle of the body (`pants.py`, `PantPanel`). */
  middle: 0.005,
} as const;
