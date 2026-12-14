/**
 * `h[0] + h[1] cos r + h[2] sin r`, `r` radians.
 */
export function sinusoidAt(h: readonly number[], r: number): number {
  return h[0]! + h[1]! * Math.cos(r) + h[2]! * Math.sin(r);
}
