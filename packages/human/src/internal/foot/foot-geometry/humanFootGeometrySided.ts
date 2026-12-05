import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** A point on a side: z turned over on the right. */
export function humanFootGeometrySided(
  p: Readonly<AutoMovieVector3Tuple>,
  sign: 1 | -1,
): AutoMovieVector3Tuple {
  return [p[0], p[1], sign * p[2]];
}
