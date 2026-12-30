import { binomialRow } from "./binomialRow";

/** Multiply scalar Bernstein polynomials using binomial-weighted convolution. */
export function multiplyBernsteinScalar(
  a: readonly number[],
  b: readonly number[],
): number[] {
  const m: number = a.length - 1;
  const n: number = b.length - 1;
  if (m === 0 || n === 0) {
    const factor: number = m === 0 ? a[0]! : b[0]!;
    const row: readonly number[] = m === 0 ? b : a;
    return row.map((value: number): number => value * factor);
  }
  const binM: Float64Array = binomialRow(m);
  const binN: Float64Array = n === m ? binM : binomialRow(n);
  const divisors: Float64Array = binomialRow(m + n);
  const out: number[] = new Array<number>(m + n + 1);
  for (let k: number = 0; k <= m + n; ++k) {
    const denom: number = divisors[k]!;
    let sum: number = 0;
    const start: number = Math.max(0, k - n);
    const end: number = Math.min(m, k);
    for (let i: number = start; i <= end; ++i)
      sum += ((binM[i]! * binN[k - i]!) / denom) * a[i]! * b[k - i]!;
    out[k] = sum;
  }
  return out;
}
