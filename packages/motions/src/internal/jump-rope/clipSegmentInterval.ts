/**
 * Clip one coordinate of a segment to a closed interval of its parameter.
 */
export function clipSegmentInterval(
  a: number,
  b: number,
  low: number,
  high: number,
): readonly [number, number] | null {
  if (a === b) return low <= a && a <= high ? [0, 1] : null;
  const enter: number = (low - a) / (b - a);
  const exit: number = (high - a) / (b - a);
  const from: number = Math.max(0, Math.min(enter, exit));
  const to: number = Math.min(1, Math.max(enter, exit));
  return from <= to ? [from, to] : null;
}
