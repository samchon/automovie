import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { cubicRate } from "./cubicRate";
import { cubicValue } from "./cubicValue";
import { curveKnotSecond } from "./curveKnotSecond";

/**
 * Read every component of a curve at a second as seen from one side.
 *
 * An attitude is written as it is stored, so its length is not 1 and its rate is that
 * of the four numbers. The caller brings the sum of a movement and its corrections to
 * unit length, and never the parts.
 *
 * @param values Takes one number for each component from `offset` on.
 * @param rates Takes their rates at the same places, when they are asked for.
 */
export function readStagedCurve(
  curve: IAutoMovieStagedCurve,
  second: number,
  side: AutoMovieCompilerSide,
  values: Float64Array,
  rates: Float64Array | null = null,
  offset: number = 0,
): void {
  const { times, width, coefficients, repeats } = curve;
  const passes: number = repeats !== undefined ? repeats.count : 1;
  const last: number = times.length - 1;
  const isLeft: boolean = side === "left";
  const firstTime: number = times[0]!;

  let piece: number;
  let pass: number;
  let localSeconds: number;
  let outside: boolean;

  if (isLeft ? !(firstTime < second) : !(firstTime <= second)) {
    piece = 0;
    pass = 0;
    localSeconds = 0;
    outside = true;
  } else {
    const lastTime: number = curveKnotSecond(times, last, passes - 1);
    if (isLeft ? lastTime < second : lastTime <= second) {
      piece = last - 1;
      pass = passes - 1;
      localSeconds = times[last]! - times[last - 1]!;
      outside = true;
    } else {
      pass = 0;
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
      piece = low;
      localSeconds = Math.max(0, second - curveKnotSecond(times, low, pass));
      outside = false;
    }
  }

  const basePiece: number = width * piece;
  const riseVec: Float64Array | undefined =
    repeats !== undefined ? repeats.rise : undefined;
  for (let c: number = 0; c < width; ++c) {
    const at: number = 4 * (basePiece + c);
    const rise: number = riseVec === undefined ? 0 : pass * riseVec[c]!;
    values[offset + c] = cubicValue(coefficients, at, localSeconds) + rise;
    if (rates !== null)
      rates[offset + c] = outside ? 0 : cubicRate(coefficients, at, localSeconds);
  }
}
