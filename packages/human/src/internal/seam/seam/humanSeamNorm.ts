/**
 * Euclidean length.
 */
export function humanSeamNorm(a: readonly number[]): number {
  return Math.hypot(...a);
}
