import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function lerp(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  f: number,
): AutoMovieVector3Tuple {
  return [
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f,
  ];
}
