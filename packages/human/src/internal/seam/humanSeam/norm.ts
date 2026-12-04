/*
 * Euclidean length.
 */
export function norm(a: readonly number[]): number {
  return Math.hypot(...a);
}
