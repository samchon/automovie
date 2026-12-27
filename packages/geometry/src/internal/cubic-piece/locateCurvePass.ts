import type { AutoMovieCompilerSide } from "@automovie/interface";

import { curveKnotSecond } from "./curveKnotSecond";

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
  const first = times[0]!;
  const period = times[times.length - 1]! - first;
  // The subtraction of two opposite times can overflow before a pass is shifted.
  if (period === Infinity || period <= 0)
    throw new RangeError("A repeated curve needs a representable positive period.");
  const begins = (pass: number): boolean => {
    const at = curveKnotSecond(times, 0, pass);
    return side === "left" ? at < second : at <= second;
  };
  const guess = Math.min(
    passes - 1,
    Math.max(0, Math.floor((second - first) / period)),
  );
  let low = 0;
  let high = passes;
  if (guess > 0 && !begins(guess)) {
    if (begins(guess - 1)) return guess - 1;
    high = guess - 1;
  } else {
    if (guess === passes - 1 || !begins(guess + 1)) return guess;
    low = guess + 1;
  }
  while (high - low > 1) {
    const middle = low + Math.floor((high - low) / 2);
    if (begins(middle)) low = middle;
    else high = middle;
  }
  return low;
}
