import { QUADRATIC_INFINITY } from "../QUADRATIC_INFINITY";

/** Return a finite scalar whose magnitude is strictly below the infinity sentinel. */
export function admitQuadraticScalar(value: number): number {
  if (!Number.isFinite(value) || Math.abs(value) >= QUADRATIC_INFINITY)
    throw new Error("Quadratic coefficients must be smaller than 1e30.");
  return value;
}
