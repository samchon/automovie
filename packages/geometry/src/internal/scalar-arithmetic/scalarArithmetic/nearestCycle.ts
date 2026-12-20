/**
 * Shift `value` by whole periods to its alias nearest `reference`.
 *
 * A value half a period away stays on, or moves to, the upper side.
 */
export function nearestCycle(
  value: number,
  reference: number,
  period: number,
): number {
  return value + period * Math.round((reference - value) / period);
}
