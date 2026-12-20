import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function cross(
  a: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
): AutoMovieVector3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
