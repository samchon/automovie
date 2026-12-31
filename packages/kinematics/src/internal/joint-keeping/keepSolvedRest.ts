import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Keep a solved rest at a joint stop when extending the incoming polynomial.
 *
 * The left evaluation can round outside the stop. A new piece can inherit
 * that last bit as a constant, or interpolate it back to the solved stop.
 * Use the solved value only when the entire outgoing polynomial is within
 * the rounding of the incoming evaluation and itself starts outside.
 */
export function keepSolvedRest(
  curve: IAutoMovieStagedCurve,
  second: number,
  value: number,
  upper: boolean,
): IAutoMovieStagedCurve {
  if (curve.repeats || curve.kind !== "scalar") return curve;
  const { times, coefficients } = curve;
  const { piece: index } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, second, "right");
  if (index <= 0 || times[index] !== second) return curve;
  const offset = 4 * index;
  const start = coefficients[offset]!;
  if (coefficients[offset + 1] !== 0 || (upper ? start <= value : start >= value)) return curve;
  const scale = (i: number, h: number) => h * (Math.abs(coefficients[i + 1]!) +
    h * (Math.abs(coefficients[i + 2]!) + h * Math.abs(coefficients[i + 3]!)));
  const incoming = Math.abs(coefficients[offset - 4]!) + scale(offset - 4, second - times[index - 1]!);
  const h = times[index + 1]! - second;
  const motion = scale(offset, h);
  // Even a one-bit displacement can carry a real velocity on a short
  // interval. Only a constant or a return to this very stop can rest.
  if (motion !== 0 && (AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, offset, h) !== value ||
    AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, offset, h) !== 0)) return curve;
  const departure = Math.abs(start - value) + motion;
  if (departure > 8 * Number.EPSILON * incoming) return curve;
  const kept = coefficients.slice();
  kept.set([value, 0, 0, 0], offset);
  return { ...curve, coefficients: kept };
}
