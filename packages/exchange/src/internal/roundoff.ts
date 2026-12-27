/**
 * Greatest rounding error of a number that several binary64 operations have made. Each
 * rounds by at most 2^-53 of its result, and no result is larger than the magnitude.
 *
 * @reference IEEE 754-2019, 4.3.1 "Rounding-direction attributes to nearest"
 * @param operations Rounded inputs, sums, products and quotients behind the number.
 */
export function roundoff(operations: number, magnitude: number): number {
  return operations * (Number.EPSILON / 2) * Math.abs(magnitude);
}
