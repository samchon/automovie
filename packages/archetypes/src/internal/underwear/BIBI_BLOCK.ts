import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";

/**
 * What a cut leaves of the proportions of a knitted top without sleeves.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/bibi` by Jonathan
 *   Haas on `designs/brian`: the defaults of the options.
 */
export const BIBI_BLOCK: Underwear.IBraBlock = {
  /** The neck's girth over its half width (`brian/src/base.mjs` 23). */
  collar: 4.8,

  /**
   * Where the source ends a bodice cut without a measured underbust: this far above
   * the waist, of the neck to the waist (`shared.mjs` 64, 98).
   */
  underbust: 1 / 6,

  /** Least level of the hem, of the underarm's (`shared.mjs` 496-499). */
  hem: 1.1,

  /** Pitch of the armhole, of half the shoulder width (`brian/src/base.mjs` 39). */
  pitch: 0.98,

  /** Roundness of the neckline (`necklineBend`, `backNeckBend`). */
  bend: 0.5,

  /**
   * How long the handles of the curves are (`shared.mjs` 180-187, 452, 206-209 with
   * `curvatureAdjustment` at one half, 616-637 and 608-614, and `front.mjs` 122-135). A
   * side that tapers to its hem is this pattern's own, and its handle lies halfway.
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
   * drops (`front.mjs` 44 and 243, `cuff.mjs` 41-52).
   */
  armhole: {
    front: { curve: 0.15, drop: 0 },
    back: { curve: 0.3, drop: 0.2 },
  },
};
