/** The dot product of two support functionals of equal length. */
export function dotXpbdSupportRows(
  a: readonly number[],
  b: readonly number[],
): number {
  /**
   * The dot product of two equal-length arrays.
   */
  let sum: number = 0;
  for (let m: number = 0; m < a.length; ++m) sum += a[m]! * b[m]!;
  return sum;
}
