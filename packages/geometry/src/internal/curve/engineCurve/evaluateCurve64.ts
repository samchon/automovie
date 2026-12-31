import type {
  IAutoMovieCurvePrimitive64,
  IAutoMovieEvaluateCurve64,
} from "@automovie/interface";

import type { ICurvePhaseProbe } from "./ICurvePhaseProbe";
import { assertCurve64 } from "./assertCurve64";
import { evaluateCurvePhase64 } from "./evaluateCurvePhase64";

/**
 * Evaluate a curve point and tangent at a phase of its declared chart.
 *
 * Interior seams select the following piece; the final endpoint reads the last
 * piece at 1. The tangent is millimetres per phase unit. Throws for invalid
 * input or unrepresentable results.
 */
export function evaluateCurve64(
  curve: IAutoMovieCurvePrimitive64,
  parameter: number,
): IAutoMovieEvaluateCurve64.IResult {
  if (parameter < 0)
    throw new Error("A nonnegative curve parameter is required");
  const probe: ICurvePhaseProbe | undefined =
    curve.type === "analyticOval"
      ? undefined
      : { parameter, index: -1, local: 0, width: 0 };
  assertCurve64(curve, probe);
  return evaluateCurvePhase64(curve, parameter, probe);
}
