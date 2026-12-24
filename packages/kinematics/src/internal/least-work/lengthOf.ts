/**
 * The length of some numbers taken together.
 *
 * Hosts may round `Math.hypot` differently, while sums, products and `Math.sqrt` are the same on
 * each of them.
 */
export function lengthOf(numbers: ArrayLike<number>): number {
  let sum: number = 0;
  for (let index: number = 0; index < numbers.length; ++index)
    sum += numbers[index]! * numbers[index]!;
  return Math.sqrt(sum);
}
