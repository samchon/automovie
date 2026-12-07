/**
 * Scalar multiple.
 */
export function humanSeamScale(a: readonly number[], s: number): number[] {
  return a.map((v: number): number => v * s);
}
