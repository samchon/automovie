import {
  type IAutoMovieCubicBezierCurve64,
  type IAutoMovieCurveLengthMeasurement64,
  type IAutoMovieWorkObserver,
} from "@automovie/interface";

import { roundingBound } from "../../scalar-arithmetic/roundingBound";
import { assertCurve64 } from "./assertCurve64";
import { integrateCubicSpeed64 } from "./integrateCubicSpeed64";

/**
 * Measure an admitted cubic curve's length in millimetres with an error bound.
 *
 * Every span may add an equal share of the deviation that earlier spans left.
 * The returned difference bounds the error of the length and exceeds the
 * deviation only by what rounding leaves unresolved. Throws on overflow or
 * without a positive deviation.
 *
 * @param work Observer of this measurement alone.
 */
export function measureCubicCurveLength64(
  curve: IAutoMovieCubicBezierCurve64,
  deviationMm: number,
  work?: IAutoMovieWorkObserver,
): IAutoMovieCurveLengthMeasurement64 {
  assertCurve64(curve);
  if (deviationMm <= 0)
    throw new Error("Cubic length needs a positive permitted deviation");
  const count: number = curve.spans.length;
  let lengthMm: number = 0;
  let differenceMm: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const measured: IAutoMovieCurveLengthMeasurement64 = integrateCubicSpeed64(
      curve.spans[i]!,
      Math.max(0, deviationMm - differenceMm) / (count - i),
      work,
    );
    lengthMm += measured.lengthMm;
    differenceMm += measured.differenceMm;
    // The first length enters the sum without rounding.
    if (i > 0) differenceMm += roundingBound(1, lengthMm);
  }
  // Detects overflow of this code's own integration, not an invalid input.
  if (lengthMm === Infinity)
    throw new Error("Cubic speed integration overflow");
  return { lengthMm, differenceMm };
}
