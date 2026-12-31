import {
  type AutoMovieVector3Tuple,
  type IAutoMovieBernsteinCurvePiece64,
  type IAutoMovieEvaluateBernstein64,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations";
import { evaluateAdmittedBernstein64 } from "./evaluateAdmittedBernstein64";

/**
 * Evaluate a Bernstein piece and its local derivative at `t` in `[0, 1]`.
 *
 * Position is in millimetres, the derivative per unit `t`. A hybrid piece uses
 * its own polynomial degree along its axis. Throws for invalid coefficients or
 * domain, an inconsistent cache or unrepresentable results.
 */
export function evaluateBernstein64(
  piece: IAutoMovieBernsteinCurvePiece64,
  t: number,
): IAutoMovieEvaluateBernstein64.IResult {
  if (
    t < 0 ||
    t > 1 ||
    piece.degree < 0 ||
    !Number.isInteger(piece.degree)
  )
    throw new Error("Invalid Bernstein degree or local parameter");
  const controls: readonly Readonly<AutoMovieVector3Tuple>[] =
    piece.primitive === "polynomialBezier"
      ? piece.controls
      : piece.homogeneousNumerator;
  const count: number = piece.degree + 1;
  if (controls.length !== count)
    throw new Error("Declared degree disagrees with complete coefficients");
  if (
    piece.parameterDomain !== undefined &&
    (piece.parameterDomain[0] !== 0 || piece.parameterDomain[1] !== 1)
  )
    throw new Error("Only normalized local domain [0,1] is supported");
  if (piece.qInterval !== undefined && piece.qInterval[1] <= piece.qInterval[0])
    throw new Error("Invalid physical path interval");

  if (piece.primitive !== "polynomialBezier") {
    const weights: readonly number[] = piece.weights;
    if (weights.length !== count)
      throw new Error("Complete positive Bernstein denominator required");
    for (let i: number = 0; i < count; ++i)
      if (weights[i]! <= 0)
        throw new Error("Complete positive Bernstein denominator required");
    if (piece.controls !== undefined) {
      const cache: readonly Readonly<AutoMovieVector3Tuple>[] = piece.controls;
      if (cache.length !== count)
        throw new Error("Derived rational control cache count mismatch");
      for (let i: number = 0; i < count; i++) {
        const w: number = weights[i]!;
        const aliasPt: Readonly<AutoMovieVector3Tuple> = cache[i]!;
        const numeratorPt: Readonly<AutoMovieVector3Tuple> = controls[i]!;
        for (let k: number = 0; k < 3; k++) {
          const numerator: number = numeratorPt[k]!;
          const actual: number = numerator / w;
          const alias: number = aliasPt[k]!;
          // An overflowed or underflowed quotient cannot confirm the cache.
          if (
            Math.abs(actual) === Infinity ||
            (numerator !== 0 && actual === 0)
          )
            throw new Error("Unresolved rational cache quotient");
          if (
            Math.abs(actual - alias) >
            32 *
              Number.EPSILON *
              Math.max(Math.abs(actual), Math.abs(alias), Number.MIN_VALUE)
          )
            throw new Error(
              "Derived cache contradicts actual numerator and denominator",
            );
        }
      }
    }
  }
  if (piece.primitive === "rationalPlanePolynomialAxisBezier") {
    if (piece.axisControls.length === 0)
      throw new Error("Complete scalar coefficients required");
    if (
      Math.abs(hypotBinary64(piece.axis[0], piece.axis[1], piece.axis[2]) - 1) >
      64 * Number.EPSILON
    )
      throw new Error("A unit axis required");
  }
  return evaluateAdmittedBernstein64(piece, t);
}
