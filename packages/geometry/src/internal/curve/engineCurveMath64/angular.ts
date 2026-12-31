import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { resolvePchipPeriodicRowSlopes } from "../../curve-interpolation/resolvePchipPeriodicRowSlopes";

/**
 * Periodic PCHIP slopes over angular widths, one width per support.
 *
 * Slopes are a third of the derivative, so a span width times one is a cubic
 * handle offset.
 */
export function angular(
  points: readonly AutoMovieVector3Tuple[],
  widths: readonly number[],
): AutoMovieVector3Tuple[] {
  if (points.length === 0 || widths.length !== points.length)
    throw new Error("Matching spline field rows required");
  if (widths.some((width: number): boolean => width <= 0))
    throw new Error("Increasing spline coordinates required");
  const slopes: AutoMovieVector3Tuple[][] | null = resolvePchipPeriodicRowSlopes(
    widths,
    points.map((point: AutoMovieVector3Tuple): AutoMovieVector3Tuple[] => [point]),
  );
  if (slopes === null) throw new Error("Spline secants must be finite");
  return slopes.map(([d]: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple => [
    d![0] / 3,
    d![1] / 3,
    d![2] / 3,
  ]);
}
