import type { AutoMovieVector2Tuple } from "@automovie/interface";

/*
 * Whether `c`, collinear with `a` and `b`, lies on the closed segment between
 * them.
 */
export function within(
  a: AutoMovieVector2Tuple,
  b: AutoMovieVector2Tuple,
  c: AutoMovieVector2Tuple,
): boolean {
  return (
    Math.min(a[0], b[0]) <= c[0] &&
    c[0] <= Math.max(a[0], b[0]) &&
    Math.min(a[1], b[1]) <= c[1] &&
    c[1] <= Math.max(a[1], b[1])
  );
}
