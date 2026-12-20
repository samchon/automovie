import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** The z component of `a × b`. */
export function cross(
  a: AutoMovieVector2Tuple,
  b: AutoMovieVector2Tuple,
): number {
  return a[0] * b[1] - a[1] * b[0];
}
