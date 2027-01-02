import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { ICurveSpot } from "./ICurveSpot";
import { locateShiftedPass } from "./locateShiftedPass";

/**
 * Find the piece of a curve that holds at a second as seen from one side.
 *
 * From the right it is the last piece that begins at or before the second, from the
 * left the last that begins before it. The knots of a later pass are compared where
 * `curveKnotSecond` puts them. The remainder of a division would put many of them
 * on the wrong side.
 *
 * @param times Seconds of the knots of one pass, strictly rising, at least two.
 * @param passes Number of passes, 1 for a curve that does not come again.
 */
export function locateCurvePiece(
  times: Float64Array,
  second: number,
  side: AutoMovieCompilerSide,
  passes: number = 1,
): ICurveSpot {
  if (passes !== 1 && (!Number.isSafeInteger(passes) || passes < 1))
    throw new RangeError(
      "A curve needs a positive safe integer number of passes.",
    );
  const last: number = times.length - 1;
  const isLeft: boolean = side === "left";
  const firstTime: number = times[0]!;
  if (isLeft ? !(firstTime < second) : !(firstTime <= second))
    return { piece: 0, pass: 0, seconds: 0, outside: true };
  const end: number = times[last]!;
  const period: number = end - firstTime;
  const lastTime: number = passes === 1 ? end : end + (passes - 1) * period;
  if (isLeft ? lastTime < second : lastTime <= second)
    return {
      piece: last - 1,
      pass: passes - 1,
      seconds: end - times[last - 1]!,
      outside: true,
    };

  const pass: number = passes === 1 ? 0 : locateShiftedPass(firstTime, period, second, side, passes);
  // Keep the addition on the knot side of the comparison. Subtracting
  // the shift from the query can change which piece owns a rounded knot.
  // Each piece can have a finite duration even when the whole period overflows.
  const shift: number = pass === 0 ? 0 : pass * period;
  let low: number = 0;
  let start: number = firstTime + shift;
  let high: number = last;
  // A cut often keeps one original end. The outside holds were
  // handled above, so only the inward side can reach either end.
  // Shifted knots of later passes can coincide after rounding.
  if (last > 1 && passes === 1 && period < Infinity) {
    if (second === firstTime) high = 1;
    else if (second === end) {
      low = last - 1;
      start = times[low]! + shift;
    }
  }
  while (high - low > 1) {
    const middle: number = low + Math.floor((high - low) / 2);
    const midTime: number = times[middle]! + shift;
    if (midTime === second && passes === 1) {
      if (!isLeft) {
        low = middle;
        start = midTime;
      } else if (low !== middle - 1) {
        low = middle - 1;
        start = times[low]! + shift;
      }
      break;
    }
    if (isLeft ? midTime < second : midTime <= second) {
      low = middle;
      start = midTime;
    } else high = middle;
  }
  return {
    piece: low,
    pass,
    seconds: Math.max(0, second - start),
    outside: false,
  };
}
