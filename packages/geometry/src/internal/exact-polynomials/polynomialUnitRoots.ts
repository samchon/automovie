import { quadraticRoots } from "../polynomial-roots/quadraticRoots";
import { distinctRoots } from "./distinctRoots";
import { horner } from "./horner";
import {
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  toMotionKeyFraction,
} from "./motionKeyFraction";
import { encloseUnitPolynomialRoots } from "./solveUnitPolynomialRoots";
import type { IGridRoots } from "./solveUnitPolynomialRoots/IGridRoots";

/**
 * Find the real roots of a polynomial on [0, 1].
 *
 * Coefficients ascend by degree, and the roots return ascending and distinct.
 * Derivative roots split [0, 1] into monotone intervals, from a cubic down by the
 * closed form of its derivative. Each sign-changing
 * interval shrinks by safeguarded Newton steps and bisection. When rounding can
 * flip a boundary sign, an exact square-free Sturm count on the input separates
 * tangency from a split.
 *
 * Adapted from Ruckig 14c9814, `include/ruckig/roots.hpp`, `shrink_interval`
 * (MIT).
 *
 * @reference [Ruckig](https://github.com/pantor/ruckig): the safeguarded Newton step in
 * an interval
 */
export function polynomialUnitRoots(input: readonly number[]): number[] {
  let degree: number = input.length - 1;
  while (degree >= 0 && input[degree] === 0) degree--;
  if (degree <= 0) return [];
  const constant: number = input[0]!;
  let scale: number = Math.max(0, Math.abs(constant));
  let positive: boolean = constant > 0;
  let negative: boolean = constant < 0;
  for (let i: number = 1; i <= degree; i++) {
    const term: number = input[i]!;
    scale = Math.max(scale, Math.abs(term));
    positive ||= term > 0;
    negative ||= term < 0;
  }
  // Every power is strictly positive on (0, 1]. Decide this before
  // normalization can round the smallest coefficient to zero.
  if (!positive || !negative) return constant === 0 ? [0] : [];
  const coefficients: number[] = new Array<number>(degree + 1);
  const signError: number =
    (4 * degree + 2) * (degree + 1) * Number.EPSILON;
  // For prefix sums s_i, p(t) = (1-t) sum_{i<n} s_i t^i + s_n t^n.
  // On the unit interval a common strict sign excludes interior roots
  // even for mixed coefficients. A prefix has at most the rounding of
  // the whole normalized endpoint sum. Leave uncertain signs undecided.
  let prefix = 0;
  let direction = Math.sign(constant);
  for (let i = 0; i <= degree; i++) {
    const value = input[i]! / scale;
    coefficients[i] = value;
    if (direction !== 0) {
      prefix += direction * value;
      if (!(prefix > signError)) direction = 0;
    }
  }
  if (direction !== 0) return [];
  // The right endpoint is always a cut. If its sign already forces exact
  // isolation, no stationary points from the derivative will be consumed.
  const end: number = horner(coefficients, degree, 1);
  if (Math.abs(end) <= signError) return exactRoots();
  const derivative: number[] = new Array<number>(degree);
  for (let i: number = 0; i < degree; i++)
    derivative[i] = (i + 1) * coefficients[i + 1]!;
  const inner: number[] = degree > 3
    ? polynomialUnitRoots(derivative)
    : quadraticRoots(derivative[2] ?? 0, derivative[1] ?? 0, derivative[0]!)
      .filter((t: number): boolean => t > 0 && t < 1)
      .sort((a: number, b: number): number => a - b);
  const cuts: number[] = new Array<number>(inner.length + 2);
  cuts[0] = 0;
  for (let i: number = 0; i < inner.length; i++) cuts[i + 1] = inner[i]!;
  cuts[inner.length + 1] = 1;

  // On [0, 1], each scaled coefficient has magnitude at most one.
  // Allow for coefficient division and the two rounded operations per term
  // in Horner's rule. At zero the original constant gives the exact sign.
  const boundary: number[] = new Array<number>(cuts.length);
  boundary[0] = Math.sign(constant);
  for (let i: number = 1; i < cuts.length - 1; ++i) {
    const cut: number = cuts[i]!;
    if (cut === 0) boundary[i] = boundary[0]!;
    else if (cut === 1) boundary[i] = end;
    else {
      const value: number = horner(coefficients, degree, cut);
      if (Math.abs(value) <= signError) return exactRoots();
      boundary[i] = value;
    }
  }
  boundary[cuts.length - 1] = end;
  function exactRoots(): number[] {
    const exact: IGridRoots = encloseUnitPolynomialRoots(
      input.slice(0, degree + 1).map(toMotionKeyFraction),
      0,
      1,
      MOTION_KEY_ZERO,
      MOTION_KEY_ONE,
    );
    const roots: number[] = exact.atStart === 0 ? [0] : [];
    for (const { start, end } of exact.interior)
      roots.push(start + (end - start) / 2);
    if (exact.atEnd === 0) roots.push(1);
    return distinctRoots(roots);
  }
  const roots: number[] = boundary[0] === 0 ? [0] : [];
  for (let i: number = 1; i < cuts.length; i++) {
    let left: number = cuts[i - 1]!;
    let right: number = cuts[i]!;
    let low: number = boundary[i - 1]!;
    const high: number = boundary[i]!;
    if (low === 0 || high === 0 || low > 0 === high > 0) continue;
    let probe: number = left + (right - left) / 2;
    let previousStep: number = right - left;
    for (;;) {
      if (left >= probe || probe >= right) {
        roots.push(probe);
        break;
      }
      const value: number = horner(coefficients, degree, probe);
      if (value === 0) {
        roots.push(probe);
        break;
      }
      if (value > 0 === low > 0) {
        left = probe;
        low = value;
      } else right = probe;
      const correction: number = value / horner(derivative, degree - 1, probe);
      const candidate: number = probe - correction;
      const next: number =
        Math.abs(2 * correction) <= previousStep &&
        candidate > left &&
        candidate < right
          ? candidate
          : left + (right - left) / 2;
      previousStep = Math.abs(next - probe);
      probe = next;
    }
  }
  return distinctRoots(roots);
}
