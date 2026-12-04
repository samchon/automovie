import type { AutoMovieVector2Tuple } from "@automovie/interface";

/*
 * A x b, the z component.
 */
export function cross(a: AutoMovieVector2Tuple, b: AutoMovieVector2Tuple): number {
  return a[0] * b[1] - a[1] * b[0];
}
