import type { IAutoMovieVector3 } from "@automovie/interface";

/** Central-difference half-steps of the normal along each world axis, metres. */
export const PHYSICAL_SHAPE_RAY_PROBES: readonly [
  IAutoMovieVector3,
  IAutoMovieVector3,
  IAutoMovieVector3,
] = [
  { x: 1e-4, y: 0, z: 0 },
  { x: 0, y: 1e-4, z: 0 },
  { x: 0, y: 0, z: 1e-4 },
];
