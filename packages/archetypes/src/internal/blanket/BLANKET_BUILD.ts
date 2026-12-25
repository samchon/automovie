import type { AutoMovieArchetypeBlanket } from "../../models/props/household/AutoMovieArchetypeBlanket";

/**
 * The rounded edge of a blanket and its fold. The sizes are estimates that an
 * author can state over.
 */
export const BLANKET_BUILD: AutoMovieArchetypeBlanket.IBuild = {
  edge: 0.25,
  shoulder: { height: 0.76, inset: 0.35 },
  flat: 1,
  foldBand: 0.1,
};
