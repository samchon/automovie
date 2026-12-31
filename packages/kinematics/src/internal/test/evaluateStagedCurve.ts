import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Components of a curve at a second as seen from the right, or their first or second rate.
 *
 * It is read as the player reads it: passes come again, and outside of its knots a curve
 * keeps the value of its nearest end at rest. At its last knot it is seen from the left, so
 * that the rates are those with which it arrives.
 */
export function evaluateStagedCurve(curve: IAutoMovieStagedCurve | null | undefined, second: number, order: 0 | 1 | 2 = 0): readonly number[] {
  if (!curve) return [Number.NaN];
  const { coefficients, repeats, times, width } = curve;
  const locate = (side: AutoMovieCompilerSide) => AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, second, side, repeats?.count ?? 1);
  const side: AutoMovieCompilerSide = locate("right").outside && !locate("left").outside ? "left" : "right";
  if (order === 2) {
    const { outside, piece, seconds } = locate(side);
    return Array.from({ length: width }, (_, component) => (outside ? 0 : AutoMovieGeometryCubicPieceOperations.cubicAcceleration(coefficients, 4 * (width * piece + component), seconds)));
  }
  const [values, rates] = [new Float64Array(width), new Float64Array(width)];
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values, rates);
  return Array.from(order === 0 ? values : rates);
}
