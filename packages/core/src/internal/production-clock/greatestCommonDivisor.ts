/**
 * Euclid's greatest common divisor of two positive integers.
 */
export function greatestCommonDivisor(left: number, right: number): number {
  let a: number = left;
  let b: number = right;
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}
