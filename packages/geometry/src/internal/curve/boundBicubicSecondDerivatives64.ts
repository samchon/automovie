import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { sumRemainder } from "../scalar-arithmetic/sumRemainder";

/** Room for the fewer than 16 roundings of a norm, its weights and the sum of all three terms. */
const ROOM: number = 1 + 16 * Number.EPSILON;

/**
 * Bound the second-derivative Taylor terms of a unit bicubic cell from above.
 *
 * The terms belong to pure `u`, mixed and pure `v` derivatives. Their plain sum also bounds
 * the whole error. A term whose differences are all exactly zero is zero.
 */
export function boundBicubicSecondDerivatives64(
  grid: AutoMovieBernsteinGrid64,
): [number, number, number] {
  const flat: Float64Array = new Float64Array(48);
  for (let row: number = 0; row < 4; ++row) {
    const r: AutoMovieBernsteinPolynomial64 = grid[row]!;
    for (let col: number = 0; col < 4; ++col) {
      const p: AutoMovieVector3Tuple = r[col]!;
      const o: number = (row * 4 + col) * 3;
      flat[o] = p[0];
      flat[o + 1] = p[1];
      flat[o + 2] = p[2];
    }
  }
  let uu: number = 0;
  let uv: number = 0;
  let vv: number = 0;
  // Bernstein differentiation gives the pure factors 3 × 2 and mixed 3 × 3.
  // Each derivative lies in the convex hull of its difference coefficients.
  for (let row: number = 0; row < 4; ++row)
    for (let col: number = 0; col < 2; ++col)
      uu = Math.max(uu, 6 * pure((row * 4 + col) * 3, 3));
  for (let row: number = 0; row < 2; ++row)
    for (let col: number = 0; col < 4; ++col)
      vv = Math.max(vv, 6 * pure((row * 4 + col) * 3, 12));
  for (let row: number = 0; row < 3; ++row)
    for (let col: number = 0; col < 3; ++col)
      uv = Math.max(uv, 9 * mixed((row * 4 + col) * 3));
  // Detects overflow of this code's own differences, not an invalid input.
  if (uu === Infinity || uv === Infinity || vv === Infinity)
    throw new Error("overflowed tensor derivative estimate");
  // Unit-cell pure and mixed interpolation errors have these Taylor weights.
  return [above(uu / 8), above(uv / 4), above(vv / 8)];

  /** Length of the second difference from an offset along one way. */
  function pure(at: number, step: number): number {
    return hypotBinary64(
      second(flat[at]!, flat[at + step]!, flat[at + 2 * step]!),
      second(flat[at + 1]!, flat[at + step + 1]!, flat[at + 2 * step + 1]!),
      second(flat[at + 2]!, flat[at + step + 2]!, flat[at + 2 * step + 2]!),
    );
  }

  /** Length of the mixed difference of the control square from an offset. */
  function mixed(at: number): number {
    return hypotBinary64(
      cross(flat[at]!, flat[at + 3]!, flat[at + 12]!, flat[at + 15]!),
      cross(flat[at + 1]!, flat[at + 4]!, flat[at + 13]!, flat[at + 16]!),
      cross(flat[at + 2]!, flat[at + 5]!, flat[at + 14]!, flat[at + 17]!),
    );
  }
}

/** Bound the magnitude of `a - 2 b + c`. */
function second(a: number, b: number, c: number): number {
  const twice: number = 2 * b;
  const part: number = c - twice;
  const value: number = part + a;
  // An overflowed part leaves the value infinite, since `a` is finite.
  if (overflowsBinary64(value)) return Infinity;
  return (
    Math.abs(value) +
    (Math.abs(sumRemainder(c, -twice, part)) +
      Math.abs(sumRemainder(part, a, value)))
  );
}

/** Bound the magnitude of `(d - c) - (b - a)`. */
function cross(a: number, b: number, c: number, d: number): number {
  const upper: number = d - c;
  const lower: number = b - a;
  const value: number = upper - lower;
  // Opposite infinities of the parts would hide the overflow in the value.
  if (
    overflowsBinary64(upper) ||
    overflowsBinary64(lower) ||
    overflowsBinary64(value)
  )
    return Infinity;
  return (
    Math.abs(value) +
    (Math.abs(sumRemainder(d, -c, upper)) +
      Math.abs(sumRemainder(b, -a, lower)) +
      Math.abs(sumRemainder(upper, -lower, value)))
  );
}

/**
 * Raise a term past its rounding.
 *
 * Below the normal range a length and its quarter each miss by half the least magnitude,
 * and the factor 9 / 4 leaves less than two of them in the mixed term.
 */
function above(term: number): number {
  return term === 0 ? 0 : term * ROOM + 2 * Number.MIN_VALUE;
}
