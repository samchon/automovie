import {
  type IMotionKeyFraction as F, MOTION_KEY_ONE, MOTION_KEY_ZERO,
  addMotionKeyFractions as add, divideMotionKeyFractions as divide,
  integerMotionKeyCoefficients, roundMotionKeyFraction as round,
  scaleMotionKeyFraction as scale, subtractMotionKeyFractions as sub,
} from "../exact-polynomials/motionKeyFraction";
import { encloseUnitPolynomialRoots } from "../exact-polynomials/solveUnitPolynomialRoots";
import { primitive } from "../exact-polynomials/solveUnitPolynomialRoots/primitive";
import { compareSweepRoots as compare } from "./compareSweepRoots";
import type { ISweepRoot } from "./ISweepRoot";

// Closed intervals retain isolated tangencies. For each directed axis the
// centre projection must be <= the sum of absolute half-edge projections.
// That sum is the maximum over the signed sums. Take the union for one
// direction and intersect across directions, including the edge crosses.
export function boxIntervals(
  initial: F[][], next: F[][], opposite?: F[][],
): [ISweepRoot, ISweepRoot][] {
  type Span = [ISweepRoot, ISweepRoot];
  type Polynomial = [F, F, F];
  const zero: ISweepRoot = { low: 0, high: 0, exact: MOTION_KEY_ZERO };
  const one: ISweepRoot = { low: 1, high: 1, exact: MOTION_KEY_ONE };
  let feasible: Span[] = [[zero, one]];
  for (const [i, row] of initial.entries()) {
    // A rigid turn gives a + b cos(theta) + c sin(theta) even on a
    // cross axis: rotate both moving factors back in the scalar triple
    // product. Values at 0, 90, 180 degrees give a+b, a+c, a-b.
    // For t = tan(theta/2), multiply through by positive 1+t^2.
    // OCCT e9852726 math_TrigonometricFunctionRoots.cxx:367-376,452-453.
    const terms: Polynomial[] = row.map((a: F, j: number): Polynomial => {
      const b: F = next[i]![j]!;
      const c: F | undefined = opposite?.[i]![j];
      return c ? [a, sub(sub(scale(b, 2n), a), c), c] : [a, sub(b, a), MOTION_KEY_ZERO];
    });
    const center: Polynomial = terms.shift()!;
    let radii: Polynomial[] = [[MOTION_KEY_ZERO, MOTION_KEY_ZERO, MOTION_KEY_ZERO]];
    for (const p of terms) {
      if (p.every((v: F): boolean => v.numerator === 0n)) continue;
      // A quadratic's Bernstein coefficients bound it on the whole
      // quadrant. Branch only for projections whose sign is unresolved.
      const signs: bigint[] = controls(p);
      const choices: bigint[] = signs.every((v: bigint): boolean => v >= 0n) ? [1n]
        : signs.every((v: bigint): boolean => v <= 0n) ? [-1n] : [1n, -1n];
      radii = radii.flatMap((r: Polynomial): Polynomial[] => choices.map((s: bigint): Polynomial =>
        [add(r[0], scale(p[0], s)), add(r[1], scale(p[1], s)), add(r[2], scale(p[2], s))]));
    }
    for (const direction of [1n, -1n]) {
      const allowed: Span[] = [];
      for (const r of radii) {
        const p: Polynomial = [sub(scale(center[0], direction), r[0]),
          sub(scale(center[1], direction), r[1]), sub(scale(center[2], direction), r[2])];
        const signs: bigint[] = controls(p);
        if (signs.every((v: bigint): boolean => v <= 0n)) {
          allowed.length = 0;
          allowed.push([zero, one]);
          break;
        }
        if (!signs.every((v: bigint): boolean => v > 0n)) allowed.push(...nonpositive(p));
      }
      if (!allowed.length) return [];
      allowed.sort((a: Span, b: Span): number => compare(a[0], b[0]));
      const clipped: Span[] = [];
      for (const [a, b] of feasible) for (const [c, d] of allowed) {
        const l: ISweepRoot = compare(a, c) < 0 ? c : a;
        const h: ISweepRoot = compare(b, d) > 0 ? d : b;
        if (compare(l, h) > 0) continue;
        const last: Span | undefined = clipped.at(-1);
        if (!last || compare(last[1], l) < 0) clipped.push([l, h]);
        else if (compare(last[1], h) < 0) last[1] = h;
      }
      if (!clipped.length) return [];
      feasible = clipped;
    }
  }
  return feasible;

  function controls([a, b, c]: Polynomial): bigint[] {
    return [a.numerator, add(scale(a, 2n), b).numerator, add(add(a, b), c).numerator];
  }

  function nonpositive(p: Polynomial): Span[] {
    if (p[2].numerator === 0n) {
      const exact: F = divide(scale(p[0], -1n), p[1]);
      const root: ISweepRoot = { low: round(exact, -1), high: round(exact, 1), exact };
      return p[1].numerator > 0n ? [[zero, root]] : [[root, one]];
    }
    // Geometry's square-free Sturm count encloses distinct roots, including
    // repeated contacts (encloseUnitPolynomialRoots.test.ts:10-29,73-91).
    const roots: ReturnType<typeof encloseUnitPolynomialRoots> =
      encloseUnitPolynomialRoots(p, 0, 1, MOTION_KEY_ZERO, MOTION_KEY_ONE);
    const spans: Span[] = [];
    let left: ISweepRoot = zero;
    let sign: number = roots.afterStart;
    if (roots.atStart === 0) spans.push([zero, zero]);
    for (const root of roots.interior) {
      if (root.count !== 1) throw new RangeError(`Unresolved roots in [${root.start}, ${root.end}]`);
      const boundary: ISweepRoot = { low: root.start, high: root.end,
        equation: primitive(integerMotionKeyCoefficients(p[2].numerator < 0n
          ? p.map((x: F): F => scale(x, -1n)) : p)).join(",") };
      spans.push([sign < 0 ? left : boundary, boundary]);
      sign = root.after;
      left = boundary;
    }
    if (sign < 0 || roots.atEnd === 0) spans.push([sign < 0 ? left : one, one]);
    return spans;
  }
}
