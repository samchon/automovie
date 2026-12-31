import { splitBernsteinScalar } from "./splitBernsteinScalar";

/** Bisect the remaining two thirds on their local chart. */
export function thirdBernsteinScalar(c: readonly number[]): number[][] {
  const [first, tail] = splitBernsteinScalar(c, 1 / 3);
  const [second, third] = splitBernsteinScalar(tail, 0.5);
  return [first, second, third];
}
