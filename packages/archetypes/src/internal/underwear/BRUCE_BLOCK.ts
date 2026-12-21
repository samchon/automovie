/**
 * The proportions of FreeSewing's boxer briefs, the defaults of its options:
 * `designs/bruce/src/back.mjs` 197-220 and `init.mjs` of freesewing/freesewing
 * `8a8de5a271` (MIT), https://github.com/freesewing/freesewing.
 *
 * Every height is a share of the hips to the upper leg.
 */
export const BRUCE_BLOCK = {
  /** What is left of the hips and the leg once the cloth stretches. */
  scale: { hips: 1 / 1.15, leg: 1 / 1.4 },

  /**
   * The unique common stretch in the hip (5 to 25%) and thigh (25 to
   * 45%) ranges of `back.mjs` 217-218. Vertical scale stays at one
   * for both cuts (`init.mjs` 7-12, 41-44).
   */
  close: { hips: 1 / 1.25, leg: 1 / 1.25 },

  /** Waistband above the hips (`rise`). */
  rise: 0.1,

  /** What the waistband rises further at each seam (`init.mjs` 12-15). */
  lift: { centre: 0.05, side: 0.05 * 0.75, front: 0.05 * 0.25 },

  /** Each piece's share of the hips (`hipRatio`, `init.mjs` 24-27). */
  hips: {
    front: 0.245,
    back: 0.315,
    side: (1 - (0.245 + 0.315)) / 2,
  },

  /** Each piece's share of the leg (`legRatio`, `init.mjs` 31-34). */
  leg: { inset: 0.3, back: 0.32, side: 1 - 0.3 - 0.32 },

  /** Width of the gusset, of the hips (`gussetRatio`). */
  gusset: 0.0666,

  /** Crotch seam sewn to the front instead of the inset (`gussetInsetRatio`). */
  tusk: 1 - 0.6,

  /** Share of the height that the inset takes below the front (`heightRatioInset`). */
  inset: 0.65,

  /** What the front widens down to the inset, of that height (`front.mjs` 46). */
  flare: 0.05,

  /**
   * The seam between the front and the inset, in gusset widths (`front.mjs`
   * 58-65, `inset.mjs` 24-33).
   */
  curve: { front: 1.3, top: 1.2, tip: 1.5, slant: 1.111 },
} as const;
