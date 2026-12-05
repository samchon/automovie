/** Forward phase distance from a to b in `[0, 2pi)`. */
export function humanBodySurfaceReadForward(a: number, b: number): number {
  const d: number = (b - a) % (2 * Math.PI);
  return d < -1e-12 ? d + 2 * Math.PI : Math.max(0, d);
}
