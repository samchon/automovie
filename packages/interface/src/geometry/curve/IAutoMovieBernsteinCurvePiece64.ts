import type { AutoMovieVector3Tuple } from "../primitive/AutoMovieVector3Tuple";
import type { IAutoMovieBernsteinCurvePiece64Polynomial } from "./IAutoMovieBernsteinCurvePiece64Polynomial";
import type { IAutoMovieBernsteinCurvePiece64Rational } from "./IAutoMovieBernsteinCurvePiece64Rational";
import type { IAutoMovieBernsteinCurvePiece64RationalPlanePolynomialAxis } from "./IAutoMovieBernsteinCurvePiece64RationalPlanePolynomialAxis";
import type { IAutoMovieCurve64 } from "./IAutoMovieCurve64";

/**
 * Describe one Bernstein curve piece on the normalized local interval `[0, 1]`.
 *
 * The Engine evaluates positions in millimetres and derivatives per local
 * parameter unit from the saved coefficients. The available fields are a
 * polynomial, a positive-weight rational curve, or a rational curve in a plane
 * with an independent polynomial along the plane's axis. Source metadata records provenance while the local
 * parameter still controls evaluation.
 */
export type IAutoMovieBernsteinCurvePiece64 =
  | IAutoMovieBernsteinCurvePiece64Polynomial
  | IAutoMovieBernsteinCurvePiece64Rational
  | IAutoMovieBernsteinCurvePiece64RationalPlanePolynomialAxis;

/** Bernstein coefficient layouts selected by `primitive`. */
export namespace IAutoMovieBernsteinCurvePiece64 {
  /**
   * Weighted position coefficients and denominator for rational evaluation.
   *
   * Both arrays have `degree + 1` entries in Bernstein order. An optional
   * derived cache describes the quotient of corresponding coefficient pairs.
   */
  export interface IRationalCoefficients
    extends IAutoMovieCurve64.IPieceMetadata {
    /**
     * Shared nonnegative integer degree of the numerator and denominator.
     *
     * @minimum 0
     */
    degree: number;

    /** XYZ positions in millimetres multiplied by their dimensionless weights. */
    homogeneousNumerator: readonly Readonly<AutoMovieVector3Tuple>[];

    /** Strictly positive finite dimensionless denominator coefficients. */
    weights: readonly number[];

    /**
     * Optional Euclidean XYZ cache in millimetres. The Engine checks each
     * component against its numerator divided by its weight.
     */
    controls?: readonly Readonly<AutoMovieVector3Tuple>[];
  }
}
