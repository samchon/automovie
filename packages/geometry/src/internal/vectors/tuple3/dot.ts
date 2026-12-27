/**
 * Return the dot product of two three-component array-like vectors.
 *
 * Reads indices 0, 1 and 2 of each operand without mutation.
 */
export function dot(a: ArrayLike<number>, b: ArrayLike<number>): number {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}
