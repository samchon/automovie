import {
  type AutoMovieCubicBezierControls3,
  type IAutoMovieCubicBezierCurve64,
  type IAutoMovieCurveLengthMeasurement64,
  type IAutoMovieCurveLengthQuadrature64,
  type IAutoMovieMeasureCurveLength64,
} from "@automovie/interface";

import { measure as measureCurveLengthQuadrature64 } from "../engineCurveLengthQuadrature64/measure";
import { assertCurve64 } from "./assertCurve64";
import { cubicSpanDerivative64 } from "./cubicSpanDerivative64";

/**
 * Estimate an admitted cubic curve's length in millimetres.
 *
 * Each span is halved until halving it moves the length by no more than its
 * share of the permitted deviation. Returns the finer length and the remaining
 * difference. Throws on overflow or without a positive deviation.
 */
export function measureCubicCurveLength64(
  curve: IAutoMovieCubicBezierCurve64,
  deviationMm: number,
): IAutoMovieCurveLengthMeasurement64 {
  assertCurve64(curve);
  if (!Number.isFinite(deviationMm) || !(deviationMm > 0))
    throw new Error("Cubic length needs a positive permitted deviation");
  const measured: IAutoMovieCurveLengthQuadrature64.IMeasureResult =
    measureCurveLengthQuadrature64(
      curve.spans.map(
        (
          p: AutoMovieCubicBezierControls3,
        ): IAutoMovieMeasureCurveLength64.IPiece => ({
          domain: { start: 0, end: 1 },
          derivative: cubicSpanDerivative64(p),
        }),
      ),
      deviationMm,
      false,
    );
  // Detects overflow of this code's own integration, not an invalid input.
  if (measured.lengthMm === Infinity)
    throw new Error("Cubic speed integration overflow");
  return {
    lengthMm: measured.lengthMm,
    differenceMm: measured.differenceMm,
  };
}
