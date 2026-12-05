/**
 * Clamp a value to [0, 1].
 *
 * NaN stays NaN, so a malformed input never passes as an endpoint.
 */
export function clampUnitInterval(value: number): number {
  return Math.min(1, Math.max(0, value));
}
