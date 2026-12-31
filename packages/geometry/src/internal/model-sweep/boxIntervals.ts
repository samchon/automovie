import {
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  divideMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { encloseUnitPolynomialRoots } from "../exact-polynomials/solveUnitPolynomialRoots";
import type { ISweepRoot } from "./ISweepRoot";
import { compareSweepRoots } from "./compareSweepRoots";
import { sweepQuadraticRoot } from "./sweepQuadraticRoot";

// Closed intervals retain isolated tangencies. For each directed axis the
// centre projection must be <= the sum of absolute half-edge projections.
// That sum is the maximum over the signed sums. Take the union for one
// direction and intersect across directions, including the edge crosses.
export function boxIntervals(
  initial: IMotionKeyFraction[][], next: IMotionKeyFraction[][], opposite?: IMotionKeyFraction[][], upperBound?: ISweepRoot,
): [ISweepRoot, ISweepRoot][] {
  type Span = [ISweepRoot, ISweepRoot];
  type Polynomial = [IMotionKeyFraction, IMotionKeyFraction, IMotionKeyFraction];
  const zero: ISweepRoot = { low: 0, high: 0, exact: MOTION_KEY_ZERO };
  const one: ISweepRoot = { low: 1, high: 1, exact: MOTION_KEY_ONE };
  const cap: ISweepRoot =
    upperBound !== undefined && compareSweepRoots(upperBound, one) < 0 ? upperBound : one;
  if (compareSweepRoots(cap, zero) < 0) return [];
  let feasible: Span[] = [[zero, cap]];
  for (const [i, row] of initial.entries()) {
    // A rigid turn gives a + b cos(theta) + c sin(theta) even on a
    // cross axis: rotate both moving factors back in the scalar triple
    // product. Values at 0, 90, 180 degrees give a+b, a+c, a-b.
    // For t = tan(theta/2), multiply through by positive 1+t^2.
    const terms: Polynomial[] = row.map((a: IMotionKeyFraction, j: number): Polynomial => {
      const b: IMotionKeyFraction = next[i]![j]!;
      const c: IMotionKeyFraction | undefined = opposite?.[i]?.[j];
      return c
        ? [a, subtractMotionKeyFractions(subtractMotionKeyFractions(scaleMotionKeyFraction(b, 2n), a), c), c]
        : [a, subtractMotionKeyFractions(b, a), MOTION_KEY_ZERO];
    });
    const center: Polynomial = terms.shift()!;
    let radii: Polynomial[] = [
      [MOTION_KEY_ZERO, MOTION_KEY_ZERO, MOTION_KEY_ZERO],
    ];
    for (const p of terms) {
      if (
        p[0].numerator === 0n &&
        p[1].numerator === 0n &&
        p[2].numerator === 0n
      )
        continue;
      // A quadratic's Bernstein coefficients bound it on the whole
      // quadrant. Branch only for projections whose sign is unresolved.
      const s0: bigint = p[0].numerator;
      const s1: bigint = controlMid(p[0], p[1]);
      const s2: bigint = controlEnd(p[0], p[1], p[2]);
      if (s0 >= 0n && s1 >= 0n && s2 >= 0n) {
        for (let k: number = 0; k < radii.length; ++k) {
          const r: Polynomial = radii[k]!;
          radii[k] = [
            p[0].numerator === 0n ? r[0] : addMotionKeyFractions(r[0], p[0]),
            p[1].numerator === 0n ? r[1] : addMotionKeyFractions(r[1], p[1]),
            p[2].numerator === 0n ? r[2] : addMotionKeyFractions(r[2], p[2]),
          ];
        }
      } else if (s0 <= 0n && s1 <= 0n && s2 <= 0n) {
        const n0: IMotionKeyFraction = scaleMotionKeyFraction(p[0], -1n);
        const n1: IMotionKeyFraction = scaleMotionKeyFraction(p[1], -1n);
        const n2: IMotionKeyFraction = scaleMotionKeyFraction(p[2], -1n);
        for (let k: number = 0; k < radii.length; ++k) {
          const r: Polynomial = radii[k]!;
          radii[k] = [
            n0.numerator === 0n ? r[0] : addMotionKeyFractions(r[0], n0),
            n1.numerator === 0n ? r[1] : addMotionKeyFractions(r[1], n1),
            n2.numerator === 0n ? r[2] : addMotionKeyFractions(r[2], n2),
          ];
        }
      } else {
        const n0: IMotionKeyFraction = scaleMotionKeyFraction(p[0], -1n);
        const n1: IMotionKeyFraction = scaleMotionKeyFraction(p[1], -1n);
        const n2: IMotionKeyFraction = scaleMotionKeyFraction(p[2], -1n);
        const nextRadii: Polynomial[] = new Array<Polynomial>(2 * radii.length);
        for (let k: number = 0; k < radii.length; ++k) {
          const r: Polynomial = radii[k]!;
          nextRadii[2 * k] = [
            p[0].numerator === 0n ? r[0] : addMotionKeyFractions(r[0], p[0]),
            p[1].numerator === 0n ? r[1] : addMotionKeyFractions(r[1], p[1]),
            p[2].numerator === 0n ? r[2] : addMotionKeyFractions(r[2], p[2]),
          ];
          nextRadii[2 * k + 1] = [
            n0.numerator === 0n ? r[0] : addMotionKeyFractions(r[0], n0),
            n1.numerator === 0n ? r[1] : addMotionKeyFractions(r[1], n1),
            n2.numerator === 0n ? r[2] : addMotionKeyFractions(r[2], n2),
          ];
        }
        radii = nextRadii;
      }
    }
    for (const direction of [1n, -1n]) {
      const c0: IMotionKeyFraction = direction === 1n ? center[0] : scaleMotionKeyFraction(center[0], -1n);
      const c1: IMotionKeyFraction = direction === 1n ? center[1] : scaleMotionKeyFraction(center[1], -1n);
      const c2: IMotionKeyFraction = direction === 1n ? center[2] : scaleMotionKeyFraction(center[2], -1n);
      const allowed: Span[] = [];
      for (let k: number = 0; k < radii.length; ++k) {
        const r: Polynomial = radii[k]!;
        const p: Polynomial = [subtractMotionKeyFractions(c0, r[0]), subtractMotionKeyFractions(c1, r[1]), subtractMotionKeyFractions(c2, r[2])];
        const s0: bigint = p[0].numerator;
        const s1: bigint = controlMid(p[0], p[1]);
        const s2: bigint = controlEnd(p[0], p[1], p[2]);
        if (s0 <= 0n && s1 <= 0n && s2 <= 0n) {
          allowed.length = 0;
          allowed.push([zero, one]);
          break;
        }
        if (s0 <= 0n || s1 <= 0n || s2 <= 0n) allowed.push(...nonpositive(p));
      }
      if (!allowed.length) return [];
      allowed.sort((a: Span, b: Span): number => compareSweepRoots(a[0], b[0]));
      // Merge overlapping or adjacent sorted allowed spans once, then intersect linearly.
      const merged: Span[] = [allowed[0]!];
      for (let m: number = 1; m < allowed.length; ++m) {
        const cur: Span = allowed[m]!;
        const prev: Span = merged[merged.length - 1]!;
        if (compareSweepRoots(prev[1], cur[0]) < 0) {
          merged.push(cur);
        } else if (compareSweepRoots(prev[1], cur[1]) < 0) {
          prev[1] = cur[1];
        }
      }
      const clipped: Span[] = [];
      let fi: number = 0;
      let ai: number = 0;
      while (fi < feasible.length && ai < merged.length) {
        const [a, b]: Span = feasible[fi]!;
        const [c, d]: Span = merged[ai]!;
        const l: ISweepRoot = compareSweepRoots(a, c) < 0 ? c : a;
        const h: ISweepRoot = compareSweepRoots(b, d) > 0 ? d : b;
        if (compareSweepRoots(l, h) <= 0) clipped.push([l, h]);
        if (compareSweepRoots(b, d) < 0) ++fi;
        else ++ai;
      }
      if (!clipped.length) return [];
      feasible = clipped;
    }
  }
  return feasible;

  // Exact signs of 2a + b and a + b + c for positive-denominator fractions without GCD reduction.
  function controlMid(a: IMotionKeyFraction, b: IMotionKeyFraction): bigint {
    if (a.numerator === 0n) return b.numerator;
    if (b.numerator === 0n) return a.numerator;
    if (a.denominator === b.denominator) return 2n * a.numerator + b.numerator;
    return 2n * a.numerator * b.denominator + b.numerator * a.denominator;
  }

  function controlEnd(a: IMotionKeyFraction, b: IMotionKeyFraction, c: IMotionKeyFraction): bigint {
    if (c.numerator === 0n) {
      if (a.numerator === 0n) return b.numerator;
      if (b.numerator === 0n) return a.numerator;
      if (a.denominator === b.denominator) return a.numerator + b.numerator;
      return a.numerator * b.denominator + b.numerator * a.denominator;
    }
    if (a.numerator === 0n) {
      if (b.numerator === 0n) return c.numerator;
      if (b.denominator === c.denominator) return b.numerator + c.numerator;
      return b.numerator * c.denominator + c.numerator * b.denominator;
    }
    if (b.numerator === 0n) {
      if (a.denominator === c.denominator) return a.numerator + c.numerator;
      return a.numerator * c.denominator + c.numerator * a.denominator;
    }
    const abNum: bigint =
      a.denominator === b.denominator
        ? a.numerator + b.numerator
        : a.numerator * b.denominator + b.numerator * a.denominator;
    const abDen: bigint =
      a.denominator === b.denominator
        ? a.denominator
        : a.denominator * b.denominator;
    if (abDen === c.denominator) return abNum + c.numerator;
    return abNum * c.denominator + c.numerator * abDen;
  }

  function nonpositive(p: Polynomial): Span[] {
    if (p[2].numerator === 0n) {
      const exact: IMotionKeyFraction = divideMotionKeyFractions(scaleMotionKeyFraction(p[0], -1n), p[1]);
      const root: ISweepRoot = {
        low: roundMotionKeyFraction(exact, -1),
        high: roundMotionKeyFraction(exact, 1),
        exact,
      };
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
    const maxHigh: number = feasible[feasible.length - 1]![1].high;
    for (const root of roots.interior) {
      if (root.start > maxHigh) break;
      if (root.count !== 1)
        throw new RangeError(`Unresolved roots in [${root.start}, ${root.end}]`);
      const boundary: ISweepRoot = sweepQuadraticRoot(p, root);
      spans.push([sign < 0 ? left : boundary, boundary]);
      sign = root.after;
      left = boundary;
    }
    if (sign < 0 || roots.atEnd === 0) spans.push([sign < 0 ? left : one, one]);
    return spans;
  }
}
