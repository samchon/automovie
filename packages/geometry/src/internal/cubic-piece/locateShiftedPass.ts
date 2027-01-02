import type { AutoMovieCompilerSide } from "@automovie/interface";

/**
 * Search repeated starts using the endpoints already read for this query.
 *
 * Keep the rounded shift on the knot side as in curveKnotSecond.
 * Coincident starts belong to different passes on the two sides.
 */
export function locateShiftedPass(
  first: number,
  period: number,
  second: number,
  side: AutoMovieCompilerSide,
  passes: number,
): number {
  // The subtraction of two opposite times can overflow before a pass is shifted.
  if (period === Infinity || period <= 0)
    throw new RangeError("A repeated curve needs a representable positive period.");
  function begins(pass: number): boolean {
    const at: number = first + (pass === 0 ? 0 : pass * period);
    return side === "left" ? at < second : at <= second;
  }
  const guess: number = Math.min(
    passes - 1,
    Math.max(0, Math.floor((second - first) / period)),
  );
  let low: number = 0;
  let high: number = passes;
  if (guess > 0 && !begins(guess)) {
    if (begins(guess - 1)) return guess - 1;
    high = guess - 1;
  } else {
    if (guess === passes - 1 || !begins(guess + 1)) return guess;
    low = guess + 1;
  }
  while (high - low > 1) {
    const middle: number = low + Math.floor((high - low) / 2);
    if (begins(middle)) low = middle;
    else high = middle;
  }
  return low;
}
