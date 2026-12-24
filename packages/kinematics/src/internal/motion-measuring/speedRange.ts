import type { AutoMovieGeometryOutwardIntervalOperations } from "@automovie/geometry";

/**
 * The range of a value with known ends that changes by no more than `travel` on the way
 * from one to the other.
 */
export function speedRange(
  first: number,
  last: number,
  travel: number,
): AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval {
  return [(first + last - travel) / 2, (first + last + travel) / 2];
}
