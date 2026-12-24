import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { ICurveSpot } from "./ICurveSpot";
import { curveKnotSecond } from "./curveKnotSecond";

/**
 * Find the piece of a curve that holds at a second as seen from one side.
 *
 * From the right it is the last piece that begins at or before the second, from the
 * left the last that begins before it. The knots of a later pass are compared where
 * {@link curveKnotSecond} puts them. The remainder of a division would put many of them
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
  const last: number = times.length - 1;
  const begun = (begin: number): boolean =>
    side === "left" ? begin < second : begin <= second;

  if (!begun(times[0]!))
    return { piece: 0, pass: 0, seconds: 0, outside: true };
  if (begun(curveKnotSecond(times, last, passes - 1)))
    return {
      piece: last - 1,
      pass: passes - 1,
      seconds: times[last]! - times[last - 1]!,
      outside: true,
    };

  let pass: number = 0;
  if (passes > 1) {
    const period: number = times[last]! - times[0]!;
    pass = Math.floor((second - times[0]!) / period);
    pass = Math.max(0, Math.min(passes - 1, pass));
    while (pass < passes - 1 && begun(curveKnotSecond(times, 0, pass + 1)))
      ++pass;
    while (pass > 0 && !begun(curveKnotSecond(times, 0, pass))) --pass;
  }

  let low: number = 0;
  let high: number = last;
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    if (begun(curveKnotSecond(times, middle, pass))) low = middle;
    else high = middle;
  }
  return {
    piece: low,
    pass,
    seconds: Math.max(0, second - curveKnotSecond(times, low, pass)),
    outside: false,
  };
}
