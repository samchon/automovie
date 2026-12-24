/** Cubic ease from zero at `from` to one at `to`, flat beyond both. */
export function easeHumanHair(from: number, to: number, value: number): number {
  const t: number = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
