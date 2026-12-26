import { evaluatePchipPowers } from "./evaluatePchipPowers";

/**
 * Evaluate a scalar spline inside its closed coordinate range, choosing the
 * right interval at interior knots. Coordinates outside the range throw.
 */
export function readPchipSplineAt(
  xs: readonly number[],
  coefficients: readonly (readonly number[])[],
  x: number,
  derivative: boolean,
): number {
  if (!(x >= xs[0]! && x <= xs.at(-1)!))
    throw new Error("Outside scalar spline coordinate range");
  let i: number = 0;
  while (i < xs.length - 2 && x >= xs[i + 1]!) i++;
  return evaluatePchipPowers(coefficients[i]!, x - xs[i]!, derivative ? 1 : 0);
}
