/*
 * A value within the unit interval either way.
 */
export function clampUnit(value: number): number {
  return Math.max(-1, Math.min(1, value));
}
