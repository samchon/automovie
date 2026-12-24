import type { AutoMovieGeometryOutwardIntervalOperations } from "@automovie/geometry";

/** The range of the square of a value with the given range. */
export function squareRange(
  range: AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval,
): AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval {
  const [a, b] = range;
  const most: number = Math.max(a * a, b * b);
  return a <= 0 && b >= 0 ? [0, most] : [Math.min(a * a, b * b), most];
}
