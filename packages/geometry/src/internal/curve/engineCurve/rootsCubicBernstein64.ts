import { evaluateBernsteinScalar } from "../../bernstein-polynomials/evaluateBernsteinScalar";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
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
  const controls = [q[0]!, q[1]!, q[2]!, q[3]!];
  const largest = Math.max(...controls.map(Math.abs));
  if (largest === 0) return [];
  // Scale before forming the derivative. Its power coefficients can
  // overflow even when every Bernstein coefficient and root is finite.
  const scale = largest > Number.MAX_VALUE / 32
    ? powerOfTwo(-6)
    : largest < powerOfTwo(-900) ? powerOfTwo(600) : 1;
  if (scale !== 1)
    for (let i = 0; i < 4; ++i) controls[i] = controls[i]! * scale;
  const q0 = controls[0]!, q1 = controls[1]!, q2 = controls[2]!, q3 = controls[3]!;
  const tolerance: number = roundingBound(15, q0, q1, q2, q3);
  if (Math.min(q0, q1, q2, q3) > tolerance ||
      Math.max(q0, q1, q2, q3) < -tolerance) return [];
  const a: number = -q0 + 3 * q1 - 3 * q2 + q3;
  const b: number = 3 * q0 - 6 * q1 + 3 * q2;
  const c: number = -3 * q0 + 3 * q1;
  function f(t: number): number {
    return evaluateBernsteinScalar(controls, t);
  }
  const critical: number[] = quadraticRoots(3 * a, 2 * b, c);
  const cuts: number[] = [0];
  for (let i: number = 0; i < critical.length; ++i) {
    const v: number = critical[i]!;
    if (v > 0 && v < 1 && v !== cuts.at(-1)) cuts.push(v);
  }
  cuts.push(1);
  if (cuts.length > 2) cuts.sort((u: number, v: number): number => u - v);
  const cutCount: number = cuts.length;
  const values: number[] = new Array<number>(cutCount);
  for (let i: number = 0; i < cutCount; ++i) values[i] = f(cuts[i]!);
  const result: number[] = [];
  let before: number | undefined;
  for (let i: number = 0; i < cutCount; ++i) {
    const t: number = cuts[i]!;
    const value: number = Math.abs(values[i]!);
    if (value > tolerance) {
      before = undefined;
      continue;
    }
    if (before === undefined) result.push(t);
    else if (value < before) result[result.length - 1] = t;
    before = Math.min(value, before ?? value);
  }
  let rise: [number, number, number] | undefined;
  for (let i: number = 1; i < cutCount; i++) {
    const low: number = values[i - 1]!;
    const high: number = values[i]!;
    if (
      low > 0 === high > 0 ||
      Math.abs(low) <= tolerance ||
      Math.abs(high) <= tolerance
    )
      continue;
    rise ??= [3 * (q1 - q0), 3 * (q2 - q1), 3 * (q3 - q2)];
    // The construction root needs the residual accuracy of its evaluation.
    result.push(
      bracketedNewton(
        (t: number) => ({
          value: f(t),
          slope: evaluateBernsteinScalar(rise!, t),
          noise: tolerance,
        }),
        cuts[i - 1]!,
        cuts[i]!,
        low < 0,
      ),
    );
  }
  if (result.length > 1) result.sort((u: number, v: number): number => u - v);
  return result;
}
