/*
 * The mask minus its mean, so its weights sum to zero.
 */
export function zeroSum(w: readonly number[]): number[] {
  const mean: number =
    w.reduce((a: number, b: number): number => a + b, 0) / w.length;
  return w.map((x: number): number => x - mean);
}
