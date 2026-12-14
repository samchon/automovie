import type { ICubicBezierAxis } from "./ICubicBezierAxis";

/**
 * Prepare one axis of a cubic Bézier from 0 to 1 through the controls `a`
 * and `b`, in Horner form, with its slope.
 */
export function prepareCubicBezierAxis(a: number, b: number): ICubicBezierAxis {
  const c: number = 3 * a;
  const d: number = 3 * (b - a) - c;
  const e: number = 1 - c - d;
  return {
    value: (s: number): number => ((e * s + d) * s + c) * s,
    slope: (s: number): number => (3 * e * s + 2 * d) * s + c,
  };
}
