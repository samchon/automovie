import { mixCoordinate } from "../curve/engineCurveMath64/mixCoordinate";
import { evaluateCubicScalar } from "./evaluateCubicScalar";

/**
 * Evaluate nonempty scalar Bernstein coefficients by de Casteljau's algorithm,
 * preserving supplied coefficients at `t = 0` and `t = 1`.
 *
 * Callers must supply at least one coefficient (an empty list has no polynomial
 * value and yields `undefined` at all `t`).
 *
 * @reference [Farin, Curves and Surfaces for CAGD (5th ed.)](https://doi.org/10.1016/B978-1-55860-737-8.X5000-5): chapter 4 de Casteljau evaluation of a Bernstein polynomial
 */
export function evaluateBernsteinScalar(
  c: readonly number[],
  t: number,
): number {
  if (t === 0) return c[0]!;
  if (t === 1) return c.at(-1)!;
  if (c.length === 1) return c[0]!;
  if (c.length === 2) {
    const first: number = c[0]!,
      second: number = c[1]!;
    return mixCoordinate(first, second, t);
  }
  if (c.length === 4) return evaluateCubicScalar(c[0]!, c[1]!, c[2]!, c[3]!, t);
  if (c.length === 3) {
    let first: number = c[0]!,
      second: number = c[1]!;
    const third: number = c[2]!;
    first = mixCoordinate(first, second, t);
    second = mixCoordinate(second, third, t);
    return mixCoordinate(first, second, t);
  }
  const row: number[] = [...c];
  for (let length: number = row.length; length > 1; length--)
    for (let i: number = 0; i + 1 < length; i++)
      row[i] = mixCoordinate(row[i]!, row[i + 1]!, t);
  return row[0]!;
}
