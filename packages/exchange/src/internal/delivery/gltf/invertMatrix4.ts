/**
 * Invert a column-major 4x4 matrix, returning `null` when it is singular or its inverse overflows.
 *
 * Each entry `m[col * 4 + row]` holds row `row`, column `col`. Cofactors are
 * assembled directly in column-major adjugate order `adj(M)[col * 4 + row] =
 * C_{col, row}` and divided by the determinant without a second transpose.
 */
export function invertMatrix4(m: readonly number[]): number[] | null {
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
  const t00: number = n22 * n33 - n32 * n23;
  const t01: number = n21 * n33 - n31 * n23;
  const t02: number = n21 * n32 - n31 * n22;
  const t03: number = n20 * n33 - n30 * n23;
  const t04: number = n20 * n32 - n30 * n22;
  const t05: number = n20 * n31 - n30 * n21;
  const out: number[] = [
    n11 * t00 - n12 * t01 + n13 * t02,
    -(n10 * t00 - n12 * t03 + n13 * t04),
    n10 * t01 - n11 * t03 + n13 * t05,
    -(n10 * t02 - n11 * t04 + n12 * t05),
    -(n01 * t00 - n02 * t01 + n03 * t02),
    n00 * t00 - n02 * t03 + n03 * t04,
    -(n00 * t01 - n01 * t03 + n03 * t05),
    n00 * t02 - n01 * t04 + n02 * t05,
    n01 * (n12 * n33 - n32 * n13) -
      n02 * (n11 * n33 - n31 * n13) +
      n03 * (n11 * n32 - n31 * n12),
    -(
      n00 * (n12 * n33 - n32 * n13) -
      n02 * (n10 * n33 - n30 * n13) +
      n03 * (n10 * n32 - n30 * n12)
    ),
    n00 * (n11 * n33 - n31 * n13) -
      n01 * (n10 * n33 - n30 * n13) +
      n03 * (n10 * n31 - n30 * n11),
    -(
      n00 * (n11 * n32 - n31 * n12) -
      n01 * (n10 * n32 - n30 * n12) +
      n02 * (n10 * n31 - n30 * n11)
    ),
    -(
      n01 * (n12 * n23 - n22 * n13) -
      n02 * (n11 * n23 - n21 * n13) +
      n03 * (n11 * n22 - n21 * n12)
    ),
    n00 * (n12 * n23 - n22 * n13) -
      n02 * (n10 * n23 - n20 * n13) +
      n03 * (n10 * n22 - n20 * n12),
    -(
      n00 * (n11 * n23 - n21 * n13) -
      n01 * (n10 * n23 - n20 * n13) +
      n03 * (n10 * n21 - n20 * n11)
    ),
    n00 * (n11 * n22 - n21 * n12) -
      n01 * (n10 * n22 - n20 * n12) +
      n02 * (n10 * n21 - n20 * n11),
  ];
  const det: number =
    n00 * out[0]! + n01 * out[1]! + n02 * out[2]! + n03 * out[3]!;
  if (det === 0) return null;
  const inv: number = 1 / det;
  const result: number[] = out.map((value: number): number => value * inv);
  // The cofactors, their sum and the reciprocal of a tiny determinant can overflow.
  const bounded: boolean =
    Math.abs(det) < Infinity &&
    result.every((value: number): boolean => Math.abs(value) < Infinity);
  return bounded ? result : null;
}
