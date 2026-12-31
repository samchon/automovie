import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * The four coefficients of one component of a curve from a second on, in seconds since
 * it. They hold up to the next knot. Outside its times the curve is constant.
 */
export function cubicFrom(
  curve: IAutoMovieStagedCurve,
  component: number,
  second: number,
): Float64Array {
  const { cubicValue, locateCurvePiece, restartCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const spot: AutoMovieGeometryCubicPieceOperations.ICurveSpot = locateCurvePiece(
    curve.times,
    second,
    "right",
    curve.repeats?.count ?? 1,
  );
  const offset: number = 4 * (curve.width * spot.piece + component);
  const rise: number = curve.repeats === undefined
    ? 0
    : spot.pass * curve.repeats.rise[component]!;
  const cubic: Float64Array = new Float64Array(4);
  // The final hold can stand elsewhere than where its last piece ends, as playback reads it.
  if (spot.outside)
    cubic[0] = spot.seconds > 0 && curve.terminal
      ? curve.terminal[component]!
      : cubicValue(curve.coefficients, offset, spot.seconds);
  else restartCubicPiece(cubic, 0, curve.coefficients, offset, spot.seconds);
  cubic[0] = cubic[0]! + rise;
  return cubic;
}
