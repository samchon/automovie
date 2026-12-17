/**
 * The proportions of FreeSewing's briefs, the defaults of its options:
 * `designs/umbra/src/base.mjs` 656-789 of freesewing/freesewing `8a8de5a271`
 * (MIT), https://github.com/freesewing/freesewing.
 */
export const UMBRA_BLOCK = {
  /** What is left of a width and a height once the cloth stretches (61-63). */
  scale: { x: 1 / 1.15, y: 1 / 1.05 },

  /** Waistband level, from the seat to the hips (`rise`). */
  rise: 0.75,

  /** Width of the crotch at its narrowest, of the cross seam (`gussetWidth`). */
  gusset: 0.12,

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

  /** The front leg's handles (249-252, `frontExposure` in 333-336). */
  front: { side: 1 / 3, gusset: 0.7 },

  /** The back leg. */
  back: {
    /** Handles at the side and the crotch (253-264, 329-332). */
    handle: 0.25,

    /** Where the plain curve is probed for its middle (285-290). */
    probe: { at: 0.6, reach: 0.01 },

    /** The middle of full coverage, of the seat's width and height (295-298). */
    full: { x: 0.7, y: 0.3 },

    /**
     * The middle drawn, weighed between the plain curve and full coverage, with
     * its direction and its handles, at 15 % exposure (307-321, `backExposure`).
     */
    middle: {
      plain: 2 * 0.15,
      turn: 2 * 0.35 * 160,
      handle: 2 * (0.15 * 0.1 + 0.35 * 0.5),
    },
  },
} as const;
