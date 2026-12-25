/**
 * Initial stand-off distances of flat garment pieces from the body before sewing, in metres,
 * chosen so front, back, sleeve, collar, lapel, pocket bag, hood and cuff pieces start clear
 * of the wearer and of one another.
 */
export const GARMENT_STAND = {
  /** Torso pieces before and behind the chest. */
  bodice: { front: 0.3, back: -0.25 },

  /** Pieces hung from the waist. */
  bottoms: { front: 0.25, back: -0.2 },

  /** Sleeve halves before and behind the arm. */
  sleeve: { front: 0.15, back: -0.15 },

  /** A band round the neck before and behind it. */
  collar: { front: 0.1, back: -0.1 },

  /**
   * A lapel before the front it is sewn to, and whatever else lies on a front.
   */
  lapel: 0.35,

  /** The bag of a pocket behind such a piece, clear of it and of the body. */
  bag: { bodice: 0.28, bottoms: { front: 0.23, back: -0.18 } },

  /** A hood above the shoulders. */
  hood: 0.1,

  /** A cuff beyond its sleeve. */
  cuff: 0.02,

  /** A piece beside the middle of the body. */
  middle: 0.005,
} as const;
