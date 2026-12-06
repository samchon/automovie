/** A two-dimensional bell of unit height. */
export function humanHeadMathBell2(x: number, y: number): number {
  return Math.exp(-x * x - y * y);
}
