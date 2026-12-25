import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** Every component of a curve at one second and side: its values, their rates and their second rates. */
export function curveState(
  curve: IAutoMovieStagedCurve,
  second: number,
  side: AutoMovieCompilerSide,
): readonly [values: Float64Array, rates: Float64Array, accelerations: Float64Array] {
  const { cubicAcceleration, locateCurvePiece, readStagedCurve } = AutoMovieGeometryCubicPieceOperations;
  const [values, rates, accelerations] = [
    new Float64Array(curve.width),
    new Float64Array(curve.width),
    new Float64Array(curve.width),
  ];
  readStagedCurve(curve, second, side, values, rates);
  const spot = locateCurvePiece(
    curve.times,
    second,
    side,
    curve.repeats?.count ?? 1,
  );
  if (!spot.outside)
    for (let component: number = 0; component < curve.width; ++component)
      accelerations[component] =
        cubicAcceleration(curve.coefficients, 4 * (curve.width * spot.piece + component), spot.seconds);
  return [values, rates, accelerations];
}
