/** The length of a vector of any number of values. */
export function lengthOf(numbers: Float64Array): number {
  return Math.sqrt(numbers.reduce((sum, one) => sum + one * one, 0));
}
