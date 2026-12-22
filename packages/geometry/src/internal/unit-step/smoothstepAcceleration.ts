/** Second derivative of cubic smoothstep `3u^2 - 2u^3`: `6 - 12u` on `(0, 1)`, zero outside. */
export function smoothstepAcceleration(u: number): number {
  if (u <= 0 || u >= 1) return 0;
  return 6 - 12 * u;
}
