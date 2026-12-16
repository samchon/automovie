import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * The point halfway between two points.
 */
export function midpoint(
  a: AutoMovieVector2Tuple,
  b: AutoMovieVector2Tuple,
): AutoMovieVector2Tuple {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}
