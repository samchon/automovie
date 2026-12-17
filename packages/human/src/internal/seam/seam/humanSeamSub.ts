/**
 * Difference.
 */
export function humanSeamSub(
  a: readonly number[],
  b: readonly number[],
): number[] {
  return a.map((v: number, k: number): number => v - b[k]!);
}
