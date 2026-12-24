import { evaluateBernsteinScalar } from "../../bernstein-polynomials/evaluateBernsteinScalar";
import { powBinary64 } from "../../binary64/binary64Operations/powBinary64";
import { bracketedBisection } from "../../numeric-search/bracketedSearch/bracketedBisection";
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
  const result: number[] = [];
  let before: number | undefined;
  for (const t of cuts) {
    const value: number = Math.abs(f(t));
    if (value > tolerance) {
      before = undefined;
      continue;
    }
    if (before === undefined) result.push(t);
    else if (value < before) result[result.length - 1] = t;
    before = Math.min(value, before ?? value);
  }
  for (let i: number = 1; i < cuts.length; i++) {
    const lo: number = cuts[i - 1]!;
    const hi: number = cuts[i]!;
    if (
      f(lo) * f(hi) >= 0 ||
      Math.abs(f(lo)) <= tolerance ||
      Math.abs(f(hi)) <= tolerance
    )
      continue;
    const sign: number = Math.sign(f(lo));
    result.push(
      bracketedBisection(
        (t: number): boolean => Math.sign(f(t)) === sign,
        lo,
        hi,
        (hi - lo) * powBinary64(2, -57.5),
        "middle",
      ),
    );
  }
  return result.sort((u: number, v: number): number => u - v);
}
