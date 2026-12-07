import {
  type AutoMovieCubicBezierControls3,
  type AutoMovieVector3Tuple,
  type IAutoMovieAnalyticOvalCurve64,
  type IAutoMovieBernsteinCurvePiece64,
  type IAutoMovieCurvePrimitive64,
  type IAutoMovieEvaluateBernstein64,
  type IAutoMovieEvaluateCurve64,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";
import { assertCurve64 } from "./assertCurve64";
import { evaluateBernstein64 } from "./evaluateBernstein64";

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
  assertCurve64(curve);
  if (curve.type === "analyticOval") {
    if (parameter > 1) throw new Error("An analytic oval uses one turn");
    // Bound inside the narrowed branch, so the hoisted readers below see the
    // oval variant.
    const oval: IAutoMovieAnalyticOvalCurve64 = curve;
    const angle: number = 2 * Math.PI * parameter;
    const cos: number = Math.cos(angle);
    const sin: number = Math.sin(angle);
    function at(k: 0 | 1 | 2): number {
      return (
        oval.center[k] +
        oval.radiusU * cos * oval.u[k] +
        oval.radiusV * sin * oval.v[k]
      );
    }
    function turn(k: 0 | 1 | 2): number {
      return (
        2 *
        Math.PI *
        (-oval.radiusU * sin * oval.u[k] + oval.radiusV * cos * oval.v[k])
      );
    }
    const point: AutoMovieVector3Tuple = [at(0), at(1), at(2)];
    const tangent: AutoMovieVector3Tuple = [turn(0), turn(1), turn(2)];
    // Detects overflow of this code's own oval evaluation, not an invalid
    // input.
    if (
      point.some(AutoMovieEngineMath.overflowsBinary64) ||
      tangent.some(AutoMovieEngineMath.overflowsBinary64)
    )
      throw new Error("Analytic oval point and tangent must remain finite");
    return { point, tangentPerParameter: tangent };
  }
  const pieces: readonly IAutoMovieBernsteinCurvePiece64[] =
    curve.type === "cubicBezier"
      ? curve.spans.map(
          (
            s: AutoMovieCubicBezierControls3,
          ): IAutoMovieBernsteinCurvePiece64 => ({
            primitive: "polynomialBezier",
            degree: 3,
            controls: s,
          }),
        )
      : curve.pieces;
  const cumulative: number[] = [0];
  for (const width of curve.phaseIntervals)
    cumulative.push(cumulative.at(-1)! + width);
  const total: number = cumulative.at(-1)!;
  if (
    pieces.length === 0 ||
    cumulative.length !== pieces.length + 1 ||
    parameter > total ||
    curve.phaseIntervals.some(
      (w: number, i: number): boolean =>
        w <= 0 || cumulative[i + 1]! <= cumulative[i]!,
    )
  )
    throw new Error("Unresolved parameter partition");
  const index: number =
    parameter === total
      ? pieces.length - 1
      : cumulative.findIndex(
          (x: number, i: number): boolean =>
            i < pieces.length &&
            parameter >= x &&
            parameter < cumulative[i + 1]!,
        );
  const width: number = curve.phaseIntervals[index]!;
  const t: number =
    parameter === total ? 1 : (parameter - cumulative[index]!) / width;
  const evaluated: IAutoMovieEvaluateBernstein64.IResult = evaluateBernstein64(
    pieces[index]!,
    t,
  );
  const tangent: AutoMovieVector3Tuple = [
    evaluated.derivative[0] / width,
    evaluated.derivative[1] / width,
    evaluated.derivative[2] / width,
  ];
  // Detects overflow of this code's own phase scaling, not an invalid input.
  if (tangent.some(AutoMovieEngineMath.overflowsBinary64))
    throw new Error("Curve tangent per parameter must remain finite");
  for (const k of [0, 1, 2] as const)
    if (evaluated.derivative[k] !== 0 && tangent[k] === 0)
      throw new Error("Unresolved physical parameter derivative underflow");
  return { point: evaluated.point, tangentPerParameter: tangent };
}
