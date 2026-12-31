import { multiplyVariation } from "../least-work/multiplyVariation";

/**
 * Bound the first to fourth rate of a number whose first rate is the part of a changing row along a direction.
 *
 * The length of a row changes by the part of its rate along the row, and an angle by the part square to an axis.
 *
 * @param direction Greatest length of the direction and of its first to third rate.
 * @param row Greatest length of the row and of its first to fourth rate.
 * @returns The bounds at the places 1 to 4, and 0 before them.
 */
export function alongVariation(direction: Float64Array, row: Float64Array): Float64Array {
  const rates: Float64Array = multiplyVariation(direction, Float64Array.of(...row.subarray(1), 0));
  return Float64Array.of(0, ...rates.subarray(0, 4));
}
