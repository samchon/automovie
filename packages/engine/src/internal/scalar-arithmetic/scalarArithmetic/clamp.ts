/**
 * Bound a value to [`low`, `high`].
 *
 * NaN stays NaN. Use {@link clampUnitInterval} for [0, 1].
 */
export function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}
