import { directedSum } from "./directedSum";

/**
 * Enclose (value - bound) + correction in the direction of one endpoint.
 * TwoSum keeps the rounding term of the subtraction before adding the
 * correction, which can be smaller than one step at either operand.
 */
export function boundDifference(
  value: number,
  bound: number,
  correction: number,
  upper: boolean,
): number {
  const high = value - bound;
  // A subtraction that overflows has no recoverable low term.
  if (Math.abs(high) === Infinity) return directedSum(value, -bound, upper);
  const part = high - value;
  const low = (value - (high - part)) + (-bound - part);
  return directedSum(high, directedSum(low, correction, upper), upper);
}
