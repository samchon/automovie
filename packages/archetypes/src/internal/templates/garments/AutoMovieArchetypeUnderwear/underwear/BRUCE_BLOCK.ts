import type { AutoMovieArchetypeUnderwear } from "../../../../../templates/garments/AutoMovieArchetypeUnderwear";

/**
 * What a cut leaves of the proportions of boxer briefs. Every height is a share of
 * the hips to the upper leg.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the defaults of the
 *   options of Bruce and the shares of its draft
 */
export const BRUCE_BLOCK: AutoMovieArchetypeUnderwear.IBoxerBriefsBlock = {
  /** What the waistband rises further at each seam. */
  lift: { centre: 0.05, side: 0.05 * 0.75, front: 0.05 * 0.25 },

  /** The front's and the back's share of the hips (`hipRatio`). */
  hips: { front: 0.245, back: 0.315 },

  /** The inset's and the back's share of the leg (`legRatio`). */
  leg: { inset: 0.3, back: 0.32 },

  /** Crotch seam sewn to the front instead of the inset (`gussetInsetRatio`). */
  tusk: 1 - 0.6,

  /** Share of the height that the inset takes below the front (`heightRatioInset`). */
  inset: 0.65,

  /** The seam between the front and the inset, in gusset widths. */
  curve: { front: 1.3, top: 1.2, tip: 1.5, slant: 1.111 },
};
