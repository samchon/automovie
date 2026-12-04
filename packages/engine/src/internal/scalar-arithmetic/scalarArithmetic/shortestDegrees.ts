/**
 * An angle in degrees wrapped to the half-open interval (-180, 180], so a
 * half turn keeps the positive sense. Use {@link wrapDegrees} for [-180, 180).
 *
 * @param degrees The angle, degrees.
 * @returns The equivalent angle in (-180, 180].
 */
export function shortestDegrees(degrees: number): number {
  const wrapped: number = degrees - 360 * Math.round(degrees / 360);
  return wrapped === -180 ? 180 : wrapped;
}
