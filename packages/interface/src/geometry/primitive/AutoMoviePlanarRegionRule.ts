/**
 * Which part of the plane two groups of regions keep: what either covers, what
 * both cover, or what the first covers and the second does not.
 */
export type AutoMoviePlanarRegionRule =
  | "union"
  | "intersection"
  | "difference";
