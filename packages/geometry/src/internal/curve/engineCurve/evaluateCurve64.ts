import {
  type AutoMovieVector3Tuple,
  type IAutoMovieAnalyticOvalCurve64,
  type IAutoMovieBernsteinCurvePiece64,
  type IAutoMovieCurvePrimitive64,
  type IAutoMovieEvaluateBernstein64,
  type IAutoMovieEvaluateCurve64,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { writeSineCosine } from "../../binary64/binary64Operations";
import { assertCurve64 } from "./assertCurve64";
import { evaluateBernstein64 } from "./evaluateBernstein64";

// Synchronous 2-slot trig scratch (no callbacks; overwritten on every call).
const TRIG_SCRATCH: Float64Array = new Float64Array(2);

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
    const oval: IAutoMovieAnalyticOvalCurve64 = curve;
    const angle: number = 2 * Math.PI * parameter;
    writeSineCosine(angle, TRIG_SCRATCH, 0);
    const sin: number = TRIG_SCRATCH[0]!;
    const cos: number = TRIG_SCRATCH[1]!;
    const rc: number = oval.radiusU * cos;
    const rs: number = oval.radiusV * sin;
    const trc: number = -oval.radiusU * sin;
    const trs: number = oval.radiusV * cos;
    const twoPi: number = 2 * Math.PI;
    const point: AutoMovieVector3Tuple = [
      oval.center[0] + rc * oval.u[0] + rs * oval.v[0],
      oval.center[1] + rc * oval.u[1] + rs * oval.v[1],
      oval.center[2] + rc * oval.u[2] + rs * oval.v[2],
    ];
    const tangent: AutoMovieVector3Tuple = [
      twoPi * (trc * oval.u[0] + trs * oval.v[0]),
      twoPi * (trc * oval.u[1] + trs * oval.v[1]),
      twoPi * (trc * oval.u[2] + trs * oval.v[2]),
    ];
    // Detects overflow of this code's own oval evaluation, not an invalid
    // input.
    if (
      AutoMovieGeometryMath.overflowsBinary64(point[0]) ||
      AutoMovieGeometryMath.overflowsBinary64(point[1]) ||
      AutoMovieGeometryMath.overflowsBinary64(point[2]) ||
      AutoMovieGeometryMath.overflowsBinary64(tangent[0]) ||
      AutoMovieGeometryMath.overflowsBinary64(tangent[1]) ||
      AutoMovieGeometryMath.overflowsBinary64(tangent[2])
    )
      throw new Error("Analytic oval point and tangent must remain finite");
    return { point, tangentPerParameter: tangent };
  }

  const intervals: readonly number[] = curve.phaseIntervals;
  const pieceCount: number =
    curve.type === "cubicBezier" ? curve.spans.length : curve.pieces.length;
  if (pieceCount === 0 || intervals.length !== pieceCount)
    throw new Error("Unresolved parameter partition");

  // Locate the span in a single cumulative pass without building a full pieces array.
  let sum: number = 0;
  let index: number = -1;
  let spanStart: number = 0;
  for (let i: number = 0; i < pieceCount; ++i) {
    const w: number = intervals[i]!;
    const next: number = sum + w;
    if (w <= 0 || next <= sum) throw new Error("Unresolved parameter partition");
    if (index < 0 && parameter < next) {
      index = i;
      spanStart = sum;
    }
    sum = next;
  }
  const total: number = sum;
  if (parameter > total) throw new Error("Unresolved parameter partition");
  if (index < 0) {
    index = pieceCount - 1;
    spanStart = total - intervals[index]!;
  }
  const width: number = intervals[index]!;
  const t: number = parameter === total ? 1 : (parameter - spanStart) / width;
  const piece: IAutoMovieBernsteinCurvePiece64 =
    curve.type === "cubicBezier"
      ? {
          primitive: "polynomialBezier",
          degree: 3,
          controls: curve.spans[index]!,
        }
      : curve.pieces[index]!;
  const evaluated: IAutoMovieEvaluateBernstein64.IResult = evaluateBernstein64(
    piece,
    t,
  );
  const dx: number = evaluated.derivative[0];
  const dy: number = evaluated.derivative[1];
  const dz: number = evaluated.derivative[2];
  const tx: number = dx / width;
  const ty: number = dy / width;
  const tz: number = dz / width;
  // Detects overflow of this code's own phase scaling, not an invalid input.
  if (
    AutoMovieGeometryMath.overflowsBinary64(tx) ||
    AutoMovieGeometryMath.overflowsBinary64(ty) ||
    AutoMovieGeometryMath.overflowsBinary64(tz)
  )
    throw new Error("Curve tangent per parameter must remain finite");
  if (
    (dx !== 0 && tx === 0) ||
    (dy !== 0 && ty === 0) ||
    (dz !== 0 && tz === 0)
  )
    throw new Error("Unresolved physical parameter derivative underflow");
  return { point: evaluated.point, tangentPerParameter: [tx, ty, tz] };
}
