import { binomialCoefficient } from "./binomialCoefficient";

/** Multiply scalar Bernstein polynomials using binomial-weighted convolution. */
export function multiplyBernsteinScalar(
  a: readonly number[],
  b: readonly number[],
): number[] {
  const m: number = a.length - 1,
    n: number = b.length - 1;
  return Array.from({ length: m + n + 1 }, (_: unknown, k: number): number => {
    let sum: number = 0;
    for (let i: number = Math.max(0, k - n); i <= Math.min(m, k); i++)
      sum +=
        ((binomialCoefficient(m, i) * binomialCoefficient(n, k - i)) /
          binomialCoefficient(m + n, k)) *
        a[i]! *
        b[k - i]!;
    return sum;
  });
}
