import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Whether the incoming cubic reads outside a solved stop by at most its evaluation error. */
export function roundedArrival(
  curve: IAutoMovieStagedCurve,
  second: number,
  read: number,
  solved: number,
  upper: boolean,
): boolean {
  if (curve.repeats || curve.kind !== "scalar" || (upper ? read <= solved : read >= solved))
    return false;
  const { coefficients, times } = curve;
  const { piece, seconds, outside } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, second, "left");
  if (outside || seconds <= 0 || times[piece + 1] !== second) return false;
  const i = piece * 4;
  if (AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, i, seconds) !== read) return false;
  const size = Math.abs(coefficients[i]!) + seconds * (Math.abs(coefficients[i + 1]!) +
    seconds * (Math.abs(coefficients[i + 2]!) + seconds * Math.abs(coefficients[i + 3]!)));
  return Math.abs(read - solved) <= 8 * Number.EPSILON * size;
}
