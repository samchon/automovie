/** Second derivative of `smootherstep` at `u`. */
export function smootherstepAcceleration(u: number): number {
  return 60 * u * (1 - u) * (1 - 2 * u);
}
