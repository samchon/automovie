/**
 * Multiply two column-major four-by-four matrices into a fresh matrix.
 *
 * For transforms, the right-hand matrix acts first. Provide complete
 * matrices. Scalar products and sums retain binary64 rounding and range.
 */
export function multiply(a: number[], b: number[]): number[] {
  const out: number[] = new Array<number>(16);
  for (let col: number = 0; col < 4; ++col)
    for (let row: number = 0; row < 4; ++row) {
      let sum: number = 0;
      for (let k: number = 0; k < 4; ++k)
        sum += a[k * 4 + row]! * b[col * 4 + k]!;
      out[col * 4 + row] = sum;
    }
  return out;
}
