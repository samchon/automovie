import type { AutoMovieGeometryOutwardIntervalOperations } from "@automovie/geometry";

/** The least and the greatest control value, between which a polynomial stays. */
export function controlRange(
  controls: readonly number[],
  error: number = 0,
): AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval {
  return [Math.min(...controls) - error, Math.max(...controls) + error];
}
