/**
 * Wrap an angle in degrees to [-180, 180).
 *
 * The difference of two headings passed through it is the signed shortest arc
 * between them.
 */
export function wrapDegrees(degrees: number): number {
  // Reduce before any shift. Adding 180 can erase a tiny heading or
  // round to an entire turn at the scale of the original angle.
  const turn = degrees % 360;
  return turn >= 180 ? turn - 360 : turn < -180 ? turn + 360 : turn + 0;
}
