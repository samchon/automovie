import { exactMatrix } from "../exactMatrix";
import { needsExactMinor } from "../needsExactMinor";
import { cofactorSum } from "./cofactorSum";

/**
 * Invert a column-major 4x4 matrix, returning `null` when it is singular or its inverse overflows.
 *
 * Each entry `m[col * 4 + row]` holds row `row`, column `col`. Cofactors are
 * assembled directly in column-major adjugate order `adj(M)[col * 4 + row] =
 * C_{col, row}` and divided by the determinant without a second transpose.
 */
export function invert(m: readonly number[]): number[] | null {
  const n00: number = m[0]!;
  const n10: number = m[1]!;
  const n20: number = m[2]!;
  const n30: number = m[3]!;
  const n01: number = m[4]!;
  const n11: number = m[5]!;
  const n21: number = m[6]!;
  const n31: number = m[7]!;
  const n02: number = m[8]!;
  const n12: number = m[9]!;
  const n22: number = m[10]!;
  const n32: number = m[11]!;
  const n03: number = m[12]!;
  const n13: number = m[13]!;
  const n23: number = m[14]!;
  const n33: number = m[15]!;
  if (
    needsExactMinor(n00) || needsExactMinor(n10) || needsExactMinor(n20) || needsExactMinor(n30) ||
    needsExactMinor(n01) || needsExactMinor(n11) || needsExactMinor(n21) || needsExactMinor(n31) ||
    needsExactMinor(n02) || needsExactMinor(n12) || needsExactMinor(n22) || needsExactMinor(n32) ||
    needsExactMinor(n03) || needsExactMinor(n13) || needsExactMinor(n23) || needsExactMinor(n33)
  )
    return exactMatrix([
      n00, n10, n20, n30,
      n01, n11, n21, n31,
      n02, n12, n22, n32,
      n03, n13, n23, n33,
    ], 4, "inverse");
  const t00: number = cofactorSum(n22 * n33, -n32 * n23);
  const t01: number = cofactorSum(n21 * n33, -n31 * n23);
  const t02: number = cofactorSum(n21 * n32, -n31 * n22);
  const t03: number = cofactorSum(n20 * n33, -n30 * n23);
  const t04: number = cofactorSum(n20 * n32, -n30 * n22);
  const t05: number = cofactorSum(n20 * n31, -n30 * n21);
  const t06: number = cofactorSum(n12 * n33, -n32 * n13);
  const t07: number = cofactorSum(n11 * n33, -n31 * n13);
  const t08: number = cofactorSum(n11 * n32, -n31 * n12);
  const t09: number = cofactorSum(n10 * n33, -n30 * n13);
  const t10: number = cofactorSum(n10 * n32, -n30 * n12);
  const t11: number = cofactorSum(n10 * n31, -n30 * n11);
  const t12: number = cofactorSum(n12 * n23, -n22 * n13);
  const t13: number = cofactorSum(n11 * n23, -n21 * n13);
  const t14: number = cofactorSum(n11 * n22, -n21 * n12);
  const t15: number = cofactorSum(n10 * n23, -n20 * n13);
  const t16: number = cofactorSum(n10 * n22, -n20 * n12);
  const t17: number = cofactorSum(n10 * n21, -n20 * n11);
  const out: number[] = [
    cofactorSum(n11 * t00, -n12 * t01, n13 * t02),
    -(cofactorSum(n10 * t00, -n12 * t03, n13 * t04)),
    cofactorSum(n10 * t01, -n11 * t03, n13 * t05),
    -(cofactorSum(n10 * t02, -n11 * t04, n12 * t05)),
    -(cofactorSum(n01 * t00, -n02 * t01, n03 * t02)),
    cofactorSum(n00 * t00, -n02 * t03, n03 * t04),
    -(cofactorSum(n00 * t01, -n01 * t03, n03 * t05)),
    cofactorSum(n00 * t02, -n01 * t04, n02 * t05),
    cofactorSum(n01 * t06, -n02 * t07, n03 * t08),
    -(cofactorSum(n00 * t06, -n02 * t09, n03 * t10)),
    cofactorSum(n00 * t07, -n01 * t09, n03 * t11),
    -(cofactorSum(n00 * t08, -n01 * t10, n02 * t11)),
    -(cofactorSum(n01 * t12, -n02 * t13, n03 * t14)),
    cofactorSum(n00 * t12, -n02 * t15, n03 * t16),
    -(cofactorSum(n00 * t13, -n01 * t15, n03 * t17)),
    cofactorSum(n00 * t14, -n01 * t16, n02 * t17),
  ];
  const det: number = cofactorSum(
    n00 * out[0]!, n01 * out[1]!, n02 * out[2]!, n03 * out[3]!,
  );
  // Bound the sum of the 24 signed products by the column maxima.
  // Allow for rounding on each product and in the cofactor expansion.
  const bound: number =
    Math.max(Math.abs(n00), Math.abs(n10), Math.abs(n20), Math.abs(n30)) *
    Math.max(Math.abs(n01), Math.abs(n11), Math.abs(n21), Math.abs(n31)) *
    Math.max(Math.abs(n02), Math.abs(n12), Math.abs(n22), Math.abs(n32)) *
    Math.max(Math.abs(n03), Math.abs(n13), Math.abs(n23), Math.abs(n33));
  if (bound === 0) return null;
  if (Math.abs(det) <= 256 * Number.EPSILON * bound)
    return exactMatrix([
      n00, n10, n20, n30,
      n01, n11, n21, n31,
      n02, n12, n22, n32,
      n03, n13, n23, n33,
    ], 4, "inverse");
  const inv: number = 1 / det;
  for (let i: number = 0; i < 16; ++i) {
    const scaled: number = out[i]! * inv;
    if (Math.abs(scaled) === Infinity) return null;
    out[i] = scaled;
  }
  return out;
}
