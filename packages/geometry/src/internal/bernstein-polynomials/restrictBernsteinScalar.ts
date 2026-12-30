import { splitBernsteinScalar } from "./splitBernsteinScalar";

/**
 * Restrict scalar coefficients while preserving their original chart
 * authority.
 */
export function restrictBernsteinScalar(
  c: readonly number[],
  a: number,
  b: number,
): number[] {
  if (!(0 <= a && a < b && b <= 1))
    throw new Error("A restriction must lie in its original chart");
  if (b === 1) return a === 0 ? c.slice() : splitBernsteinScalar(c, a)[1];
  const left: number[] = splitBernsteinScalar(c, b)[0];
  return a === 0 ? left : splitBernsteinScalar(left, a / b)[1];
}
