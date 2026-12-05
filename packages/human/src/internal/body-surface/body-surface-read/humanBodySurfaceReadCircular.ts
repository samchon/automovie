/** Shortest circular distance between two phases. */
export function humanBodySurfaceReadCircular(a: number, b: number): number {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}
