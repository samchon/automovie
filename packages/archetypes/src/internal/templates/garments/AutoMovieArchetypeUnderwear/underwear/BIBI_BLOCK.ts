import type { AutoMovieArchetypeUnderwear } from "../../../../../templates/garments/AutoMovieArchetypeUnderwear";

/**
 * What a cut leaves of the proportions of a knitted top without sleeves.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the defaults of the
 *   options of Bibi by Jonathan Haas, on Brian
 */
export const BIBI_BLOCK: AutoMovieArchetypeUnderwear.IBraBlock = {
  /** The neck's girth over its half width. */
  collar: 4.8,

  /**
   * Where the source ends a bodice cut without a measured underbust: this far above
   * the waist, of the neck to the waist.
   */
  underbust: 1 / 6,

  /** Least level of the hem, of the underarm's. */
  hem: 1.1,

  /** Pitch of the armhole, of half the shoulder width. */
  pitch: 0.98,

  /** Roundness of the neckline (`necklineBend`, `backNeckBend`). */
  bend: 0.5,

  /**
   * How long the handles of the curves are, that of the hem with
   * `curvatureAdjustment` at one half. A side that tapers to its hem is this
   * pattern's own, and its handle lies halfway.
   */
  handles: {
    bust: 0.2,
    taper: 0.5,
    waist: 0.2,
    hem: 0.5,
    underarm: 0.75,
    strap: 0.2,
    neck: 0.2,
  },

  /**
   * What the armhole's handles move toward their corner, and how far that corner
   * drops.
   */
  armhole: {
    front: { curve: 0.15, drop: 0 },
    back: { curve: 0.3, drop: 0.2 },
  },
};
