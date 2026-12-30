import { AutoMovieGeometryMath } from "@automovie/geometry";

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

/** Round the sum towards the requested endpoint only if a low term was lost. */
export function directedSum(a: number, b: number, upper: boolean): number {
  const sum = a + b;
  // Keep open limits, but round overflow of two bounded operands inward on one side.
  if (Math.abs(sum) === Infinity) {
    if (Math.abs(a) === Infinity || Math.abs(b) === Infinity) return sum;
    return upper === (sum > 0) ? sum : Math.sign(sum) * Number.MAX_VALUE;
  }
  const part = sum - a;
  const error = (a - (sum - part)) + (b - part);
  if (upper ? error <= 0 : error >= 0) return sum;
  if (sum === (upper ? Number.MAX_VALUE : -Number.MAX_VALUE))
    return upper ? Infinity : -Infinity;
  return AutoMovieGeometryMath.adjacentFloat64(sum, upper);
}
