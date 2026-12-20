/** First derivative of `smootherstep` at `u`. */
export function smootherstepRate(u: number): number {
  return 30 * u * u * (1 - u) * (1 - u);
}
