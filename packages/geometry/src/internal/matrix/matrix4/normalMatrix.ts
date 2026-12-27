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
  const c00: number = m5 * m10 - m6 * m9;
  const c01: number = m2 * m9 - m1 * m10;
  const c02: number = m1 * m6 - m2 * m5;
  const c10: number = m6 * m8 - m4 * m10;
  const c11: number = m0 * m10 - m2 * m8;
  const c12: number = m2 * m4 - m0 * m6;
  const c20: number = m4 * m9 - m5 * m8;
  const c21: number = m1 * m8 - m0 * m9;
  const c22: number = m0 * m5 - m1 * m4;
  const det: number = m0 * c00 + m4 * c01 + m8 * c02;
  if (det === 0) return null;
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
  // Determinant, its reciprocal, or a scaled cofactor can overflow binary64.
  const bounded: boolean =
    Math.abs(det) < Infinity &&
    Math.abs(inv) < Infinity &&
    out.every((value: number): boolean => Math.abs(value) < Infinity);
  return bounded ? out : null;
}
