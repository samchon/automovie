import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Midpoint. */
export function humanSegmentFrameMid(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
}
