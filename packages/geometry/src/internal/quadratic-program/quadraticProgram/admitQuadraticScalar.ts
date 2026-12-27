import { QUADRATIC_INFINITY } from "../QUADRATIC_INFINITY";

/** Return a finite scalar whose magnitude is strictly below the infinity sentinel. */
export function admitQuadraticScalar(value: number): number {
  if (Math.abs(value) < QUADRATIC_INFINITY) return value;
  throw new Error("Quadratic coefficients must be smaller than 1e30.");
}
