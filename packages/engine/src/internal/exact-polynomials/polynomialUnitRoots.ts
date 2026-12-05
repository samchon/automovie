import {
  toMotionKeyFraction,
  MOTION_KEY_ZERO,
  MOTION_KEY_ONE,
} from "./motionKeyFraction";
import { encloseUnitPolynomialRoots } from "./solveUnitPolynomialRoots";

/** Evaluate the normalized polynomial at `x` by Horner's rule. */
function horner(
  coefficients: readonly number[],
  degree: number,
  x: number,
): number {
  let value: number = coefficients[degree]!;
  for (let i: number = degree - 1; i >= 0; i--)
    value = value * x + coefficients[i]!;
  return value;
}

/** Sort `roots` ascending in place and return them without repeats. */
function distinctRoots(roots: number[]): number[] {
  roots.sort((a: number, b: number): number => a - b);
  return roots.filter(
    (root: number, index: number): boolean =>
      index === 0 || root !== roots[index - 1],
  );
}

/**
 * Find the real roots of a polynomial on [0, 1].
 *
 * Coefficients ascend by degree, and the roots return ascending and distinct.
 * Derivative roots split [0, 1] into monotone intervals. Each sign-changing
 * interval shrinks by safeguarded Newton steps and bisection. When rounding can
 * flip a boundary sign, an exact square-free Sturm count on the input separates
 * tangency from a split.
 *
 * Adapted from Ruckig 14c9814, `include/ruckig/roots.hpp`, `shrink_interval`
 * (MIT).
 */
export function polynomialUnitRoots(input: readonly number[]): number[] {
  let degree: number = input.length - 1;
  while (degree >= 0 && input[degree] === 0) degree--;
  if (degree <= 0) return [];
  let scale: number = 0;
  for (let i: number = 0; i <= degree; i++)
    scale = Math.max(scale, Math.abs(input[i]!));
  const coefficients: number[] = new Array<number>(degree + 1);
  for (let i: number = 0; i <= degree; i++)
    coefficients[i] = input[i]! / scale;
  const derivative: number[] = new Array<number>(degree);
  for (let i: number = 0; i < degree; i++)
    derivative[i] = (i + 1) * coefficients[i + 1]!;
  const inner: number[] = polynomialUnitRoots(derivative);
  const cuts: number[] = new Array<number>(inner.length + 2);
  cuts[0] = 0;
  for (let i: number = 0; i < inner.length; i++) cuts[i + 1] = inner[i]!;
  cuts[inner.length + 1] = 1;

  // On [0, 1], each scaled coefficient has magnitude at most one.
  // Allow for coefficient division and the two rounded operations per term
  // in Horner's rule. At zero the original constant gives the exact sign.
  const signError: number =
    (4 * degree + 2) * (degree + 1) * Number.EPSILON;
  const boundary: number[] = cuts.map((cut: number): number =>
    cut === 0 ? Math.sign(input[0]!) : horner(coefficients, degree, cut),
  );
  if (
    cuts.some(
      (cut: number, i: number): boolean =>
        cut !== 0 && Math.abs(boundary[i]!) <= signError,
    )
  ) {
    const exact = encloseUnitPolynomialRoots(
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
