import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveSpot } from "./ICurveSpot";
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
  const spot: ICurveSpot = locateCurvePiece(
    curve.times,
    second,
    side,
    curve.repeats?.count ?? 1,
  );
  for (let c: number = 0; c < curve.width; ++c) {
    const at: number = 4 * (curve.width * spot.piece + c);
    const rise: number =
      curve.repeats === undefined ? 0 : spot.pass * curve.repeats.rise[c]!;
    values[offset +
      c] =
      cubicValue(curve.coefficients, at, spot.seconds) + rise;
    if (rates !== null)
      rates[offset + c] = spot.outside
        ? 0
        : cubicRate(curve.coefficients, at, spot.seconds);
  }
}
