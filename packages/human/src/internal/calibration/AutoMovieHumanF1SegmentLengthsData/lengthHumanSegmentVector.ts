import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function lengthHumanSegmentVector(v: AutoMovieVector3Tuple): number {
  return Math.hypot(v[0], v[1], v[2]);
}
