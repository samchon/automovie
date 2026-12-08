import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Evaluate point `origin + distance * direction` along a ray, mm.
 *
 * Basis: `Derived` (exact Euclidean affine ray evaluation).
 */
export function humanFaceCentresAlong(
  origin: AutoMovieVector3Tuple,
  direction: AutoMovieVector3Tuple,
  distance: number,
): AutoMovieVector3Tuple {
  return [
    origin[0] + distance * direction[0],
    origin[1] + distance * direction[1],
    origin[2] + distance * direction[2],
  ];
}
