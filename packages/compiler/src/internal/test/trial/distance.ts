import type { IAutoMovieVector3 } from "@automovie/interface";

/** Metres between two places. */
export function distance(one: IAutoMovieVector3, other: IAutoMovieVector3): number {
  return Math.hypot(one.x - other.x, one.y - other.y, one.z - other.z);
}
