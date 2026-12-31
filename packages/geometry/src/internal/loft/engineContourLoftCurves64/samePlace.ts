import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Tell whether two points have equal coordinates. */
export function samePlace(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}
