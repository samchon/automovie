/*
 * Whether a value is an integer within `[low, high]`.
 */
export function integerWithin(
  value: number,
  low: number,
  high: number,
): boolean {
  return Number.isInteger(value) && value >= low && value <= high;
}
