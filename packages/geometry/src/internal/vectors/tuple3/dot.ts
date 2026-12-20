import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function dot(
  a: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
