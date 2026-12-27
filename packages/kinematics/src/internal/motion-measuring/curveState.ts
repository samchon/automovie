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
  const { cubicAcceleration, cubicRate, cubicValue, locateCurvePiece } = AutoMovieGeometryCubicPieceOperations;
  const { times, width, coefficients, repeats } = curve;
  const [values, rates, accelerations] = [
    new Float64Array(width),
    new Float64Array(width),
    new Float64Array(width),
  ];
  const { piece, pass, seconds, outside } = locateCurvePiece(
    times,
    second,
    side,
    repeats?.count ?? 1,
  );
  for (let component: number = 0; component < width; ++component) {
    const at: number = 4 * (width * piece + component);
    values[component] =
      cubicValue(coefficients, at, seconds) + (repeats ? pass * repeats.rise[component]! : 0);
    if (outside) continue;
    rates[component] = cubicRate(coefficients, at, seconds);
    accelerations[component] = cubicAcceleration(coefficients, at, seconds);
  }
  return [values, rates, accelerations];
}
