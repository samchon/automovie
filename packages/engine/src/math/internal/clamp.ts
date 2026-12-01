/*
 * Bound a scalar to a closed interval; NaN stays NaN.
 */
export function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}
