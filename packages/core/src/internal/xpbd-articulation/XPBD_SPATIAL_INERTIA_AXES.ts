import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The 3x3 identity's columns.
 */
export const XPBD_SPATIAL_INERTIA_AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];
