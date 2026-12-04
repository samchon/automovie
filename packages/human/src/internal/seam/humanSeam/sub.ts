/*
 * Difference.
 */
export function sub(a: readonly number[], b: readonly number[]): number[] {
  return a.map((v: number, k: number): number => v - b[k]!);
}
