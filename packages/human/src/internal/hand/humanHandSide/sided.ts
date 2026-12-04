import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function sided(
  p: Readonly<AutoMovieVector3Tuple>,
  sign: 1 | -1,
): AutoMovieVector3Tuple {
  return [p[0], p[1], sign * p[2]];
}
