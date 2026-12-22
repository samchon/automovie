import { readLoftSeamCurvatures } from "./readLoftSeamCurvatures";

/** Read a cubic spline's slopes at its knots from its second derivatives. */
export function readLoftSeamSlopes(
  t: readonly number[],
  values: readonly (readonly number[])[],
  M: readonly (readonly number[])[] = readLoftSeamCurvatures(t, values),
): number[][] {
  const n: number = t.length;
  const out: number[][] = new Array<number[]>(n);
  for (let i: number = 0; i < n; ++i) {
    // Left end of the interval to the right, or right end of the last.
    const lo: number = i < n - 1 ? i : n - 2;
    const hi: number = lo + 1;
    const h: number = t[hi]! - t[lo]!;
    const vLo: readonly number[] = values[lo]!;
    const vHi: readonly number[] = values[hi]!;
    const mLo: readonly number[] = M[lo]!;
    const mHi: readonly number[] = M[hi]!;
    const width: number = values[i]!.length;
    const row: number[] = new Array<number>(width);
    if (i === lo) {
      for (let col: number = 0; col < width; ++col) {
        const secant: number = (vHi[col]! - vLo[col]!) / h;
        row[col] = secant - (h * (2 * mLo[col]! + mHi[col]!)) / 6;
      }
    } else {
      for (let col: number = 0; col < width; ++col) {
        const secant: number = (vHi[col]! - vLo[col]!) / h;
        row[col] = secant + (h * (mLo[col]! + 2 * mHi[col]!)) / 6;
      }
    }
    out[i] = row;
  }
  return out;
}
