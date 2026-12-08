import type { AutoMovieVector2Tuple } from "@automovie/interface";

/*
 * Sign of the turn from `a` to `b` to `c`.
 */
export function orient(
  a: AutoMovieVector2Tuple,
  b: AutoMovieVector2Tuple,
  c: AutoMovieVector2Tuple,
): number {
  return Math.sign(
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
  );
}
