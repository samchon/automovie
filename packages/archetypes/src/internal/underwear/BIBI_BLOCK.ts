/**
 * The proportions of FreeSewing's knitted top, the defaults of its options
 * without sleeves: `designs/bibi` by Jonathan Haas on `designs/brian`, of
 * freesewing/freesewing `8a8de5a271` (MIT),
 * https://github.com/freesewing/freesewing.
 */
export const BIBI_BLOCK = {
  /** The neck's girth over its half width (`brian/src/base.mjs` 23). */
  collar: 4.8,

  /** Girth over the body's (`waistband.mjs` 21-31). */
  girth: { chest: 1.02, waist: 1.05 },

  /**
   * Sports design for 30% extension across both girths with a band 5%
   * shorter than the hem. Retain the block's minimum armhole depth
   * and deepest ribbing (`waistband.mjs` 56-65 and `cuff.mjs` 16, 34-39),
   * tapering the underbust hem directly toward the ribcage waist width.
   */
  close: {
    girth: { chest: 1 / 1.3, waist: 1 / 1.3 },
    underarm: 1 + 0.1,
    waist: 0.5,
    underbustChestShare: 0.3,
    band: { height: 0.15, length: 0.95 },
  },

  /** Least width at the waist, of the chest's (`waistband.mjs` 86). */
  waist: 0.95,

  /**
   * Waist to the underarm, of the same measure on the body: 2 % for
   * `armholeDepth` and half of 5 % for `bicepsEase` (`cuff.mjs` 16 and 34,
   * `brian/src/base.mjs` 114).
   */
  underarm: 1 - 0.02 - 0.05 / 2,

  /**
   * Where the source ends a bodice cut without a measured underbust: this far above
   * the waist, of the neck to the waist (`shared.mjs` 64, 98).
   */
  underbust: 1 / 6,

  /** Least level of the hem, of the underarm's (`shared.mjs` 496-499). */
  hem: 1.1,

  /** Neckline and strap from the neck along the shoulder (`waistband.mjs` 66-67). */
  strap: { inner: 0.15 * (1 - 0.4), outer: 0.15 * (1 - 0.4) + 0.4 },

  /** Pitch of the armhole, of half the shoulder width (`brian/src/base.mjs` 39). */
  pitch: 0.98,

  /** Depth of the neckline toward the bust (`front.mjs` 42, `waistband.mjs` 50). */
  neck: { front: 0.25, back: 0.06 },

  /** Roundness of the neckline (`necklineBend`, `backNeckBend`). */
  bend: 0.5,

  /**
   * What the armhole's handles move toward their corner, and how far that corner
   * drops (`front.mjs` 44 and 243, `cuff.mjs` 41-52).
   */
  armhole: {
    front: { curve: 0.15, drop: 0 },
    back: { curve: 0.3, drop: 0.2 },
  },

  /**
   * The band under the bust: its height, of the neck to the hips, and its length,
   * of the hem it is sewn to (`waistband.mjs` 56-65).
   */
  band: { height: 0.1, length: 1 - 0.15 },
} as const;
