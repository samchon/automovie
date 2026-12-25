import type { AutoMovieArchetypeHarp } from "../../models/music/AutoMovieArchetypeHarp";

/** The sizes are estimates that an author can state over. */
export const HARP_REFERENCE: Readonly<
  Record<AutoMovieArchetypeHarp.Dimension, number>
> = {
  height: 1.25,
  depth: 0.62,
  shoulderHeight: 0.85,
  neckRise: 0.2,
  footHeight: 0.08,
  boxWidth: 0.26,
  boxThickness: 0.1,
  pillarDiameter: 0.045,
  neckWidth: 0.05,
  stringDiameter: 0.0012,
  mass: 9,
};
