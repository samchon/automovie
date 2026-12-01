/*
 * An angle in degrees wrapped to (-180, 180] by rounding to the nearest turn.
 */
export function shortestDegreesMath(degrees: number): number {
  const wrapped: number = degrees - 360 * Math.round(degrees / 360);
  return wrapped === -180 ? 180 : wrapped;
}
