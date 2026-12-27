import {
  type AutoMovieVector3Tuple,
  type IAutoMovieBernsteinCurvePiece64,
  type IAutoMovieEvaluateBernstein64,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import type { IBernsteinSample } from "./IBernsteinSample";

/**
 * Evaluate a Bernstein piece and its local derivative at `t` in `[0, 1]`.
 *
 * Position is in millimetres, the derivative per unit `t`. A hybrid piece uses
 * its own polynomial degree along its axis. Throws for invalid coefficients or domain, an
 * inconsistent cache or unrepresentable results.
 */
export function evaluateBernstein64(
  piece: IAutoMovieBernsteinCurvePiece64,
  t: number,
): IAutoMovieEvaluateBernstein64.IResult {
  if (
    !(t >= 0 &&
    t <= 1) ||
    !(piece.degree >=
    0) ||
    !Number.isInteger(piece.degree)
  )
    throw new Error("Invalid Bernstein degree or local parameter");
  const controls: readonly Readonly<AutoMovieVector3Tuple>[] =
    piece.primitive === "polynomialBezier"
      ? piece.controls
      : piece.homogeneousNumerator;
  if (controls.length !== piece.degree + 1)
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
    if (weights.length !== controls.length)
      throw new Error("Complete positive Bernstein denominator required");
    for (const weight of weights)
      if (!(weight > 0))
        throw new Error("Complete positive Bernstein denominator required");
    if (piece.controls !== undefined) {
      const cache: readonly Readonly<AutoMovieVector3Tuple>[] = piece.controls;
      if (cache.length !== controls.length)
        throw new Error("Derived rational control cache count mismatch");
      for (let i: number = 0; i < controls.length; i++) {
        for (let k: number = 0; k < 3; k++) {
          const numerator: number = controls[i]![k]!;
          const actual: number = numerator / weights[i]!;
          const alias: number = cache[i]![k]!;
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
  /**
   * Read the de Casteljau value, or Infinity once a step overflows.
   *
   * Each step is tested before it can meet another infinity.
   */
  function casteljau(a: readonly number[]): number {
    if (t === 0) return a[0]!;
    if (t === 1) return a[a.length - 1]!;
    const work: number[] = [...a];
    for (let n: number = work.length - 1; n > 0; n--)
      for (let i: number = 0; i < n; i++) {
        work[i] = work[i]! + t * (work[i + 1]! - work[i]!);
        // Detects overflow of this code's own step, not an invalid input.
        if (AutoMovieGeometryMath.overflowsBinary64(work[i]!)) return Infinity;
      }
    return work[0]!;
  }
  function difference(a: readonly number[]): number[] {
    return a.length === 1
      ? [0]
      : a
          .slice(1)
          .map((x: number, i: number): number => (a.length - 1) * (x - a[i]!));
  }
  function sample(coefficients: readonly number[]): IBernsteinSample {
    const point: number = casteljau(coefficients);
    const differences: number[] = difference(coefficients);
    // Overflow of this code's own differences or evaluation, never an invalid
    // input, selects the rescaled retry.
    const derivative: number = differences.some(
      AutoMovieGeometryMath.overflowsBinary64,
    )
      ? Infinity
      : casteljau(differences);
    if (point !== Infinity && derivative !== Infinity)
      return { point, derivative };
    // Both evaluation and differentiation are homogeneous in the
    // coefficients. Retry only arithmetic outside the ordinary range.
    let scale: number = 0;
    for (const coefficient of coefficients)
      scale = Math.max(scale, Math.abs(coefficient));
    const normalized: number[] = coefficients.map(
      (coefficient: number): number => coefficient / scale,
    );
    return {
      point: point !== Infinity ? point : scale * casteljau(normalized),
      derivative:
        derivative !== Infinity
          ? derivative
          : scale * casteljau(difference(normalized)),
    };
  }
  function product(a: number, b: number): number {
    const result: number = a * b;
    if (a !== 0 && b !== 0 && result === 0)
      throw new Error("Unresolved product underflow");
    return result;
  }
  function quotient(a: number, b: number): number {
    const result: number = a / b;
    if (a !== 0 && result === 0)
      throw new Error("Unresolved quotient underflow");
    return result;
  }
  const p: AutoMovieVector3Tuple = [0, 0, 0];
  const d: AutoMovieVector3Tuple = [0, 0, 0];
  for (const k of [0, 1, 2] as const) {
    const coefficients: readonly number[] = controls.map(
      (control: Readonly<AutoMovieVector3Tuple>): number => control[k],
    );
    const evaluated: IBernsteinSample = sample(coefficients);
    p[k] = evaluated.point;
    d[k] = evaluated.derivative;
  }
  if (piece.primitive !== "polynomialBezier") {
    const denominator: IBernsteinSample = sample(piece.weights);
    const q: number = denominator.point;
    const dq: number = denominator.derivative;
    // The upper bound detects overflow of this code's own denominator, not an
    // invalid input.
    if (q === Infinity || q <= 0)
      throw new Error("Unresolved positive denominator");
    const square: number = product(q, q);
    for (const k of [0, 1, 2] as const) {
      const point: number = quotient(p[k], q);
      // Overflow of this code's own products selects the divided form; these
      // tests never judge an input and run before opposite infinities meet.
      let numerator: number = Infinity;
      if (!AutoMovieGeometryMath.overflowsBinary64(square)) {
        const forward: number = product(d[k], q);
        const backward: number = product(p[k], dq);
        if (
          !AutoMovieGeometryMath.overflowsBinary64(forward) &&
          !AutoMovieGeometryMath.overflowsBinary64(backward)
        )
          numerator = forward - backward;
      }
      // Divide by the positive denominator before combining terms when
      // homogeneous products exceed their binary64 range.
      d[k] = AutoMovieGeometryMath.overflowsBinary64(numerator)
        ? quotient(d[k], q) - product(point, quotient(dq, q))
        : quotient(numerator, square);
      p[k] = point;
    }
  }
  if (piece.primitive === "rationalPlanePolynomialAxisBezier") {
    const { axis }: { axis: Readonly<AutoMovieVector3Tuple> } = piece;
    const along: IBernsteinSample = sample(piece.axisControls);
    // Replace the component along the axis and leave the others as they are.
    const point: number =
      along.point - (p[0] * axis[0] + p[1] * axis[1] + p[2] * axis[2]);
    const derivative: number =
      along.derivative - (d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2]);
    for (const k of [0, 1, 2] as const) {
      p[k] += point * axis[k];
      d[k] += derivative * axis[k];
    }
  }
  // Detects overflow of this code's own evaluation, not an invalid input.
  if (
    p.some(AutoMovieGeometryMath.overflowsBinary64) ||
    d.some(AutoMovieGeometryMath.overflowsBinary64)
  )
    throw new Error("Bernstein point and derivative must remain finite");
  return { point: p, derivative: d };
}
