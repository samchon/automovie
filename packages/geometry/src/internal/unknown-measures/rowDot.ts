/** The sum of the products of two rows of one length. */
export function rowDot(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, value, i) => sum + value * b[i]!, 0);
}
