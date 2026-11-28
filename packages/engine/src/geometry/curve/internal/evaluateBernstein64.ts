import type {
  AutoMovieVector3Tuple,
  IAutoMovieBernsteinCurvePiece64,
  IAutoMovieEvaluateBernstein64,
} from "@automovie/interface";

import { overflowsBinary64 } from "../../../math/internal/overflowsBinary64";

/*
 * Evaluate an admitted Bernstein piece at local t in [0,1], returning position
 * in millimetres and its derivative per local t. De Casteljau evaluation
 * preserves the supplied degree; rational coordinates use the quotient rule and
 * hybrid Y uses its independent polynomial degree.
 * Parameter piece: Complete actual coefficient field; enclosing primitive admission
 * supplies dense-array guarantees.
 * Parameter t: Normalized local parameter, including both endpoints.
 * Error for inconsistent degree, domain or cache, nonpositive
 * denominator or unresolved underflow.
 */
export function evaluateBernstein64(
  piece: IAutoMovieBernsteinCurvePiece64,
  t: number,
): IAutoMovieEvaluateBernstein64.IResult {
  if (t < 0 || t > 1 || piece.degree < 0)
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
    throw new Error("Invalid physical course interval");
  if (piece.primitive !== "polynomialBezier") {
    const weights: readonly number[] = piece.weights;
    if (weights.length !== controls.length)
      throw new Error("Complete positive Bernstein denominator required");
    for (const weight of weights)
      if (weight <= 0)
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
  if (piece.primitive === "rationalXZPolynomialYBezier") {
    if (piece.polynomialYControls.length === 0)
      throw new Error("Complete scalar coefficients required");
  }
  /*
   * De Casteljau value of finite coefficients, or Infinity once a step
   * overflows. Each step is tested before it can meet another infinity.
   */
  function casteljau(a: readonly number[]): number {
    if (t === 0) return a[0]!;
    if (t === 1) return a[a.length - 1]!;
    const work: number[] = [...a];
    for (let n: number = work.length - 1; n > 0; n--)
      for (let i: number = 0; i < n; i++) {
        work[i] = work[i]! + t * (work[i + 1]! - work[i]!);
        // Detects overflow of this code's own step, not an invalid input.
        if (overflowsBinary64(work[i]!)) return Infinity;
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
    const derivative: number = differences.some(overflowsBinary64)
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
    const coefficients: readonly number[] =
      k === 1 && piece.primitive === "rationalXZPolynomialYBezier"
        ? piece.polynomialYControls
        : controls.map(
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
      if (k === 1 && piece.primitive === "rationalXZPolynomialYBezier")
        continue;
      const point: number = quotient(p[k], q);
      // Overflow of this code's own products selects the divided form; these
      // tests never judge an input and run before opposite infinities meet.
      let numerator: number = Infinity;
      if (!overflowsBinary64(square)) {
        const forward: number = product(d[k], q);
        const backward: number = product(p[k], dq);
        if (!overflowsBinary64(forward) && !overflowsBinary64(backward))
          numerator = forward - backward;
      }
      // Divide by the positive denominator before combining terms when
      // homogeneous products exceed their binary64 range.
      d[k] = overflowsBinary64(numerator)
        ? quotient(d[k], q) - product(point, quotient(dq, q))
        : quotient(numerator, square);
      p[k] = point;
    }
  }
  // Detects overflow of this code's own evaluation, not an invalid input.
  if (p.some(overflowsBinary64) || d.some(overflowsBinary64))
    throw new Error("Bernstein point and derivative must remain finite");
  return { point: p, derivative: d };
}

/*
 * One scalar coefficient row's value and first derivative at the local t.
 */
interface IBernsteinSample {
  point: number;
  derivative: number;
}
