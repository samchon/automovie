import type { AutoMovieArchetypeFoldingKnife } from "../../models/props/tool/AutoMovieArchetypeFoldingKnife";

/**
 * A pocket folding knife with a three-inch blade (3 × 0.0254 m). No source is
 * read: the blade, the handle (the closed blade's length plus a bolster), its
 * thickness and width and the mass are provisional construction estimates.
 */
export const FOLDING_KNIFE_SIZE: Readonly<AutoMovieArchetypeFoldingKnife.ISize> = {
  blade: 3 * 0.0254,
  handle: 3 * 0.0254 + 0.025,
  width: 0.022,
  thickness: 0.012,
  mass: 0.09,
};
