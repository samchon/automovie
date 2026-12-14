import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";

/*
 * Smallest in-plane angle between two 180-periodic grain directions.
 */
export function grainDeviation(left: number, right: number): number {
  const delta: number = positiveModulo(left - right, 180);
  return Math.min(delta, 180 - delta);
}
