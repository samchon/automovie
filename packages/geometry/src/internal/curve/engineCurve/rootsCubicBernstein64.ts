import { evaluateBernsteinScalar } from "../../bernstein-polynomials/evaluateBernsteinScalar";
import { bracketedNewton } from "../../numeric-search/bracketedSearch/bracketedNewton";
import { quadraticRoots } from "../../polynomial-roots/quadraticRoots";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";

/**
 * Approximate the isolated roots of a scalar cubic Bernstein on `[0, 1]`.
 *
 * Critical points split sign-monotone intervals. A value counts as zero within
 * the rounding de Casteljau's algorithm leaves in it: three levels of a
 * difference, a product and a sum, five roundings of the largest coefficient
 * each. Critical points that follow each other at zero enclose no other value,
 * so they are one root, taken where the value is least.
 */
export function rootsCubicBernstein64(q: readonly number[]): number[] {
  const a: number = -q[0]! + 3 * q[1]! - 3 * q[2]! + q[3]!;
  const b: number = 3 * q[0]! - 6 * q[1]! + 3 * q[2]!;
  const c: number = -3 * q[0]! + 3 * q[1]!;
  if (q.every((v: number): boolean => v === 0)) return [];
  function f(t: number): number {
    return evaluateBernsteinScalar(q, t);
  }
  const tolerance: number = roundingBound(15, ...q);
  const cuts: number[] = [0, 1, ...quadraticRoots(3 * a, 2 * b, c)]
    .filter((v: number): boolean => v >= 0 && v <= 1)
    .sort((u: number, v: number): number => u - v);
  const values: number[] = cuts.map(f);
  const rise: number[] = [0, 1, 2].map((k): number => 3 * (q[k + 1]! - q[k]!));
  const result: number[] = [];
  let before: number | undefined;
  for (const [i, t] of cuts.entries()) {
    const value: number = Math.abs(values[i]!);
    if (value > tolerance) {
      before = undefined;
      continue;
    }
    if (before === undefined) result.push(t);
    else if (value < before) result[result.length - 1] = t;
    before = Math.min(value, before ?? value);
  }
  for (let i: number = 1; i < cuts.length; i++) {
    const low: number = values[i - 1]!;
    const high: number = values[i]!;
    if (
      low > 0 === high > 0 ||
      Math.abs(low) <= tolerance ||
      Math.abs(high) <= tolerance
    )
      continue;
    // The support loft admits a phase whose slack is within rounding, so the search goes that far.
    result.push(
      bracketedNewton(
        (t: number) => ({
          value: f(t),
          slope: evaluateBernsteinScalar(rise, t),
          noise: tolerance,
        }),
        cuts[i - 1]!,
        cuts[i]!,
        low < 0,
      ),
    );
  }
  return result.sort((u: number, v: number): number => u - v);
}
