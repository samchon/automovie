import { elevateBernsteinScalar } from "./elevateBernsteinScalar";

/** Elevate to a common degree, then add the scaled scalar polynomial. */
export function addBernsteinScalar(
  a: readonly number[],
  b: readonly number[],
  factor: number = 1,
): number[] {
  const degree: number = Math.max(a.length, b.length) - 1,
    x: number[] = elevateBernsteinScalar(a, degree),
    y: number[] = elevateBernsteinScalar(b, degree);
  return x.map((p: number, i: number): number => p + factor * y[i]!);
}
