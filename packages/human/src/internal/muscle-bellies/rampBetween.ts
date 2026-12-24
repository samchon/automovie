/** A smooth step from 0 at `from` to 1 at `to`, which may lie below it. */
export function rampBetween(from: number, to: number, x: number): number {
  const u: number = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return u * u * (3 - 2 * u);
}
