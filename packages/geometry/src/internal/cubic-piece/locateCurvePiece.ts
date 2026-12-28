import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { ICurveSpot } from "./ICurveSpot";
import { curveKnotSecond } from "./curveKnotSecond";
import { locateCurvePass } from "./locateCurvePass";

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
  if (passes !== 1 && (!Number.isSafeInteger(passes) || passes < 1))
    throw new RangeError(
      "A curve needs a positive safe integer number of passes.",
    );
  const last: number = times.length - 1;
  const isLeft: boolean = side === "left";
  const firstTime: number = times[0]!;
  if (isLeft ? !(firstTime < second) : !(firstTime <= second))
    return { piece: 0, pass: 0, seconds: 0, outside: true };
  const lastTime: number =
    passes === 1 ? times[last]! : curveKnotSecond(times, last, passes - 1);
  if (isLeft ? lastTime < second : lastTime <= second)
    return {
      piece: last - 1,
      pass: passes - 1,
      seconds: times[last]! - times[last - 1]!,
      outside: true,
    };

  const pass: number = locateCurvePass(times, second, side, passes);
  let low: number = 0;
  let high: number = last;
  while (high - low > 1) {
    const middle: number = low + Math.floor((high - low) / 2);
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
