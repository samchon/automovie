/*
 * The dot product of two masks.
 */
export function subdivisionRingEigenbasisDot(
  a: readonly number[],
  b: readonly number[],
): number {
  return a.reduce(
    (sum: number, x: number, i: number): number => sum + x * b[i]!,
    0,
  );
}
