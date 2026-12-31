import { elevateBernsteinScalar } from "./elevateBernsteinScalar";

/** Elevate to a common degree, then add the scaled scalar polynomial. */
export function addBernsteinScalar(
  a: readonly number[],
  b: readonly number[],
  factor: number = 1,
): number[] {
  const degree: number = Math.max(a.length, b.length) - 1;
  const x: readonly number[] =
    a.length < b.length ? elevateBernsteinScalar(a, degree) : a;
  const y: readonly number[] =
    b.length < a.length ? elevateBernsteinScalar(b, degree) : b;
  const out: number[] = new Array<number>(degree + 1);
  for (let i: number = 0; i <= degree; ++i) out[i] = x[i]! + factor * y[i]!;
  return out;
}
