import type { AutoMovieCompilerSide } from "@automovie/interface";

import { locateShiftedPass } from "./locateShiftedPass";

/**
 * Locate the zero-based pass of a repeated curve, clamped to its two ends.
 *
 * A quotient usually gives the pass or its neighbour. The rounded starts can
 * coincide, so compare them on the requested side and halve any remaining
 * range of pass numbers. Each midpoint then lies strictly between its ends.
 *
 * @param times Increasing seconds of the knots of one pass.
 * @param passes Positive safe integer, including the first pass.
 */
export function locateCurvePass(
  times: Float64Array,
  second: number,
  side: AutoMovieCompilerSide,
  passes: number,
): number {
  if (passes === 1) return 0;
  if (!Number.isSafeInteger(passes) || passes < 1)
    throw new RangeError("A curve needs a positive safe integer number of passes.");
  const first: number = times[0]!;
  const period: number = times[times.length - 1]! - first;
  return locateShiftedPass(first, period, second, side, passes);
}
