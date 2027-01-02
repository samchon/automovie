import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { cubicRate } from "./cubicRate";
import { cubicValue } from "./cubicValue";
import { locateCurvePiece } from "./locateCurvePiece";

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
  const { piece, pass, seconds: localSeconds, outside } = locateCurvePiece(
    times,
    second,
    side,
    passes,
  );
  const basePiece: number = width * piece;
  // The first outside interval holds the initial value. Only the final hold
  // sees the outgoing jump, after the last repetition has played.
  const terminal = outside && localSeconds > 0 ? curve.terminal : undefined;
  if (width === 1 && repeats === undefined) {
    const at: number = 4 * piece;
    // The zero rise converts a negative zero value to positive zero.
    values[offset + 0] =
      (terminal ? terminal[0]! : cubicValue(coefficients, at, localSeconds)) + 0;
    if (rates !== null)
      rates[offset + 0] = outside ? 0 : cubicRate(coefficients, at, localSeconds);
    return;
  }
  const riseVec: Float64Array | undefined =
    repeats !== undefined ? repeats.rise : undefined;
  for (let c: number = 0; c < width; ++c) {
    const at: number = 4 * (basePiece + c);
    const rise: number = riseVec === undefined ? 0 : pass * riseVec[c]!;
    values[offset + c] =
      (terminal ? terminal[c]! : cubicValue(coefficients, at, localSeconds)) + rise;
    if (rates !== null)
      rates[offset +
        c] =
        outside ? 0 : cubicRate(coefficients, at, localSeconds);
  }
}
