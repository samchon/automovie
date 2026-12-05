import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Read a world point's mirror on a side. */
export function humanHandSideSided(
  p: Readonly<AutoMovieVector3Tuple>,
  sign: 1 | -1,
): AutoMovieVector3Tuple {
  return [p[0], p[1], sign * p[2]];
}
