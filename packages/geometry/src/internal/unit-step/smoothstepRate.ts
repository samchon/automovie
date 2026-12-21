/** First derivative of cubic smoothstep `3u^2 - 2u^3`: `6u(1 - u)` on `[0, 1]`, zero outside. */
export function smoothstepRate(u: number): number {
  if (u <= 0 || u >= 1) return 0;
  return 6 * u * (1 - u);
}
