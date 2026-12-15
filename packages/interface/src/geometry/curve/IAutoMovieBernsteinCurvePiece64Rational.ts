import type { IAutoMovieBernsteinCurvePiece64 } from "./IAutoMovieBernsteinCurvePiece64";

/** Rational position and quotient-rule derivative on all three axes. */
export interface IAutoMovieBernsteinCurvePiece64Rational
  extends IAutoMovieBernsteinCurvePiece64.IRationalCoefficients {
  /** Selects rational evaluation on XYZ. */
  primitive: "rationalBezier";
}
