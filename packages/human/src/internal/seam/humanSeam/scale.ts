/*
 * Scalar multiple.
 */
export function scale(a: readonly number[], s: number): number[] {
  return a.map((v: number): number => v * s);
}
