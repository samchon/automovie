import { exactMatrix } from "../exactMatrix";
import { needsExactMinor } from "../needsExactMinor";
import { cofactorSum } from "./cofactorSum";

/**
 * Compute the row-major 3x3 normal matrix (inverse-transpose of the upper-left
 * 3x3 linear block) of a column-major 4x4 matrix, or `null` when singular or
 * overflowing.
 *
 * For a linear transform `A` stored in columns `(m[0..2], m[4..6], m[8..10])`,
 * the cofactor matrix `C` satisfies `A^-T = C / det(A)` directly in row-major
 * order `out[row * 3 + col] = C_{row, col} / det(A)`.
 */
export function normalMatrix(m: readonly number[]): number[] | null {
  const m0: number = m[0]!;
  const m1: number = m[1]!;
  const m2: number = m[2]!;
  const m4: number = m[4]!;
  const m5: number = m[5]!;
  const m6: number = m[6]!;
  const m8: number = m[8]!;
  const m9: number = m[9]!;
  const m10: number = m[10]!;
  if (
    needsExactMinor(m0) || needsExactMinor(m1) || needsExactMinor(m2) ||
    needsExactMinor(m4) || needsExactMinor(m5) || needsExactMinor(m6) ||
    needsExactMinor(m8) || needsExactMinor(m9) || needsExactMinor(m10)
  )
    return exactMatrix([
      m0, m1, m2,
      m4, m5, m6,
      m8, m9, m10,
    ], 3, "inverse");
  const c00: number = cofactorSum(m5 * m10, -m6 * m9);
  const c01: number = cofactorSum(m2 * m9, -m1 * m10);
  const c02: number = cofactorSum(m1 * m6, -m2 * m5);
  const c10: number = cofactorSum(m6 * m8, -m4 * m10);
  const c11: number = cofactorSum(m0 * m10, -m2 * m8);
  const c12: number = cofactorSum(m2 * m4, -m0 * m6);
  const c20: number = cofactorSum(m4 * m9, -m5 * m8);
  const c21: number = cofactorSum(m1 * m8, -m0 * m9);
  const c22: number = cofactorSum(m0 * m5, -m1 * m4);
  const det: number = cofactorSum(m0 * c00, m4 * c01, m8 * c02);
  // Bound the sum of the six signed products by the column maxima.
  // Allow for rounding on each product and in the cofactor expansion.
  const bound: number =
    Math.max(Math.abs(m0), Math.abs(m1), Math.abs(m2)) *
    Math.max(Math.abs(m4), Math.abs(m5), Math.abs(m6)) *
    Math.max(Math.abs(m8), Math.abs(m9), Math.abs(m10));
  if (bound === 0) return null;
  if (Math.abs(det) <= 64 * Number.EPSILON * bound)
    return exactMatrix([
      m0, m1, m2,
      m4, m5, m6,
      m8, m9, m10,
    ], 3, "inverse");
  const inv: number = 1 / det;
  const out: number[] = [
    c00 * inv,
    c01 * inv,
    c02 * inv,
    c10 * inv,
    c11 * inv,
    c12 * inv,
    c20 * inv,
    c21 * inv,
    c22 * inv,
  ];
  for (let i: number = 0; i < 9; ++i)
    if (Math.abs(out[i]!) === Infinity) return null;
  return out;
}
