import { AutoMovieGeometrySceneGraphOperations } from "@automovie/geometry";
import { IAutoMovieDrivenCurve } from "@automovie/interface";

const prepareEvaluateDrivenCurve = AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve;

/**
 * Evaluate a piecewise-linear driven-key curve.
 *
 * Supply a nonempty curve with strictly increasing finite source positions
 * and finite outputs. An absent source uses the first key. The endpoints hold
 * outside the authored interval. Interior samples use linear interpolation.
 */
export function evaluateDrivenCurve(
  source: number | undefined,
  curve: IAutoMovieDrivenCurve,
): number {
  return prepareEvaluateDrivenCurve(curve)(source);
}
