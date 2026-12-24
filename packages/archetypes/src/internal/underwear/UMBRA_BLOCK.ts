import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";

/**
 * What a cut leaves of the proportions of briefs.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/umbra/src/base.mjs`
 *   656-789: the defaults of the options.
 */
export const UMBRA_BLOCK: Underwear.IBriefsBlock = {
  /** Crotch seam, from the narrowest level to the back leg (`splitPosition`). */
  split: 0.11,

  /** Least cloth above the leg opening, of the seat's girth (`minFabricWidth`). */
  least: 0.02,

  /** Width the front gives to the back (`frontReduction`). */
  reduction: 0.1,

  /** Each waistband's fall at the centre, of half the cross seam, and its curve. */
  dip: {
    /** `frontDip` and `frontDipShape`. */
    front: { fall: 0.025, shape: 0.75 },

    /** `backDip` and `backDipShape`. */
    back: { fall: -0.025, shape: 0.8 },
  },

  /** The front leg's handle at the side (249-252). */
  front: { side: 1 / 3 },

  /** The back leg. */
  back: {
    /** Handles at the side and the crotch (253-264, 329-332). */
    handle: 0.25,

    /** Where the plain curve has its middle (285-290). */
    plain: 0.6,

    /** The middle of full coverage, of the seat's width and height (295-298). */
    full: { x: 0.7, y: 0.3 },

    /**
     * The leg's direction in degrees and its handles, of the seat's width, at full
     * coverage and on the plain curve. `backExposure` weighs the two (307-321).
     */
    middle: { turn: 160, handle: { full: 0.5, plain: 0.1 } },
  },
};
