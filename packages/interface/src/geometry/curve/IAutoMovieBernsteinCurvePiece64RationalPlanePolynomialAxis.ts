import type { AutoMovieVector3Tuple } from "../primitive/AutoMovieVector3Tuple";
import type { IAutoMovieBernsteinCurvePiece64 } from "./IAutoMovieBernsteinCurvePiece64";

/**
 * Rational motion in the plane across an axis, with an independently evaluated
 * polynomial along the axis.
 */
export interface IAutoMovieBernsteinCurvePiece64RationalPlanePolynomialAxis
  extends IAutoMovieBernsteinCurvePiece64.IRationalCoefficients {
  /** Selects rational evaluation across the axis and polynomial along it. */
  primitive: "rationalPlanePolynomialAxisBezier";

  /** Unit axis in the curve's frame, such as `[0, 1, 0]` for height. */
  axis: Readonly<AutoMovieVector3Tuple>;

  /**
   * Nonempty Bernstein coefficients along the axis, in millimetres. Their count
   * minus one gives that degree. They replace the rational position's own
   * component along the axis, in the final position and derivative, while the
   * optional cache describes the numerator and weight quotient before it.
   *
   * @minItems 1
   */
  axisControls: readonly number[];
}
