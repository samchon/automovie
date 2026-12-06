import type { IAutoMovieHumanHeadArcs } from "@automovie/interface";

/** The arcs read on the head circumference; the rest read the bizygomatic breadth. */
export const HUMAN_HEAD_ARCS_ON_CIRCUMFERENCE: readonly (keyof IAutoMovieHumanHeadArcs.IArcs)[] =
  ["coronal", "crinion", "minimumFrontal"];
