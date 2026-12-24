import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";

/**
 * What a cut leaves of the proportions of boxer briefs. Every height is a share of
 * the hips to the upper leg.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/bruce/src/back.mjs`
 *   197-220 and `init.mjs`: the defaults of the options and the shares of the draft.
 */
export const BRUCE_BLOCK: Underwear.IBoxerBriefsBlock = {
  /** What the waistband rises further at each seam (`init.mjs` 12-15). */
  lift: { centre: 0.05, side: 0.05 * 0.75, front: 0.05 * 0.25 },

  /** The front's and the back's share of the hips (`hipRatio`, `init.mjs` 24-27). */
  hips: { front: 0.245, back: 0.315 },

  /** The inset's and the back's share of the leg (`legRatio`, `init.mjs` 31-34). */
  leg: { inset: 0.3, back: 0.32 },

  /** Crotch seam sewn to the front instead of the inset (`gussetInsetRatio`). */
  tusk: 1 - 0.6,

  /** Share of the height that the inset takes below the front (`heightRatioInset`). */
  inset: 0.65,

  /**
   * The seam between the front and the inset, in gusset widths (`front.mjs`
   * 58-65, `inset.mjs` 24-33).
   */
  curve: { front: 1.3, top: 1.2, tip: 1.5, slant: 1.111 },
};
