/**
 * Bound a scalar to a closed interval. Use {@link clampUnitInterval} for [0,
 * 1].
 *
 * @param value The scalar; NaN stays NaN.
 * @param low The interval's lower end.
 * @param high The interval's upper end, at least `low`.
 * @returns `low` below it, `high` above it, else `value`.
 */
export function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}
