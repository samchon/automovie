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
  const isLeft: boolean = side === "left";
  const firstTime: number = times[0]!;
  if (isLeft ? !(firstTime < second) : !(firstTime <= second))
    return { piece: 0, pass: 0, seconds: 0, outside: true };
  const lastTime: number = curveKnotSecond(times, last, passes - 1);
  if (isLeft ? lastTime < second : lastTime <= second)
    return {
      piece: last - 1,
      pass: passes - 1,
      seconds: times[last]! - times[last - 1]!,
      outside: true,
    };

  let pass: number = 0;
  if (passes > 1) {
    const period: number = times[last]! - firstTime;
    pass = Math.floor((second - firstTime) / period);
    pass = Math.max(0, Math.min(passes - 1, pass));
    while (pass < passes - 1) {
      const nextBegin: number = curveKnotSecond(times, 0, pass + 1);
      if (isLeft ? nextBegin < second : nextBegin <= second) ++pass;
      else break;
    }
    while (pass > 0) {
      const curBegin: number = curveKnotSecond(times, 0, pass);
      if (isLeft ? !(curBegin < second) : !(curBegin <= second)) --pass;
      else break;
    }
  }

  let low: number = 0;
  let high: number = last;
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    const midTime: number = curveKnotSecond(times, middle, pass);
    if (isLeft ? midTime < second : midTime <= second) low = middle;
    else high = middle;
  }
  return {
    piece: low,
    pass,
    seconds: Math.max(0, second - curveKnotSecond(times, low, pass)),
    outside: false,
  };
}
