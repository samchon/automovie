import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Two independent axes exposed by the bicycle's rigid frame.
 */
export const BICYCLE_ORIENTATION_AXES: readonly IAutoMovieVector3[] = [
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];
