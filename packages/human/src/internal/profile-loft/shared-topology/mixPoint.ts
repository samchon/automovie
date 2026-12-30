import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Linearly blend two 3D points `a` and `b` with factor `t in [0, 1]`. */
export function mixPoint(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  t: number,
): AutoMovieVector3Tuple {
  const u: number = 1 - t;
  return [u * a[0] + t * b[0], u * a[1] + t * b[1], u * a[2] + t * b[2]];
}
