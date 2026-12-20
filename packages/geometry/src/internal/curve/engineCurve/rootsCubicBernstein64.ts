import { powBinary64 } from "../../binary64/binary64Operations/powBinary64";
import { bracketedBisection } from "../../numeric-search/bracketedSearch/bracketedBisection";
import { quadraticRoots } from "../../polynomial-roots/quadraticRoots";

/**
 * Approximate the isolated roots of a scalar cubic Bernstein on `[0, 1]`.
 *
 * Critical points split sign-monotone intervals. Values within 64 ε of zero,
 * scaled by coefficient magnitude, count as zero.
 */
export function rootsCubicBernstein64(q: readonly number[]): number[] {
  const a: number = -q[0]! + 3 * q[1]! - 3 * q[2]! + q[3]!;
  const b: number = 3 * q[0]! - 6 * q[1]! + 3 * q[2]!;
  const c: number = -3 * q[0]! + 3 * q[1]!;
  const d: number = q[0]!;
  if (a === 0 && b === 0 && c === 0 && d === 0) return [];
  function f(t: number): number {
    return ((a * t + b) * t + c) * t + d;
  }
  const scale: number = Math.max(
    ...q.map((v: number): number => Math.abs(v)),
    1,
  );
  const tolerance: number = 64 * Number.EPSILON * scale;
  const critical: number[] = [0, 1];
  const aa: number = 3 * a;
  const bb: number = 2 * b;
  if (Math.abs(aa) < Number.EPSILON * scale) {
    if (Math.abs(bb) > Number.EPSILON * scale) critical.push(-c / bb);
  } else critical.push(...quadraticRoots(aa, bb, c));
  const cuts: number[] = critical
    .filter((v: number): boolean => v >= 0 && v <= 1)
    .sort((u: number, v: number): number => u - v);
  const result: number[] = [];
  function put(t: number): void {
    if (!result.some((v: number): boolean => Math.abs(t - v) < 1e-10))
      result.push(t);
  }
  for (const t of cuts) if (Math.abs(f(t)) <= tolerance) put(t);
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
    put(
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
