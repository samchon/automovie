/**
 * Wrap an angle in degrees to (-180, 180].
 *
 * A half turn keeps the positive sense. Use {@link wrapDegrees} for [-180,
 * 180).
 */
export function shortestDegrees(degrees: number): number {
  const wrapped: number = degrees - 360 * Math.round(degrees / 360);
  return wrapped === -180 ? 180 : wrapped;
}
