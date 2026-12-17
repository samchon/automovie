import { admitQuadraticScalar } from "./admitQuadraticScalar";

/**
 * Require a vector's agreed length and every coefficient below the sentinel.
 */
export function admitQuadraticVector(
  values: readonly number[],
  length: number,
): void {
  if (values.length !== length)
    throw new Error("Quadratic vector dimensions must agree.");
  for (let at: number = 0; at < values.length; at++)
    admitQuadraticScalar(values[at]!);
}
