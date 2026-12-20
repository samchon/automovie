import type { IAutoMovieVector3 } from "@automovie/interface";

/** The coordinate directions used for box pruning, in x, y, z order. */
export const UNIT_AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];
