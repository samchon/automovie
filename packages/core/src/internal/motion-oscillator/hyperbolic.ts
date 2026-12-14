/** The overdamped pole split divided by the angular frequency. */
export function hyperbolic(zeta: number): number {
  return Math.sqrt(zeta - 1) * Math.sqrt(zeta + 1);
}
