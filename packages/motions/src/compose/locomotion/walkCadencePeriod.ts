/*
 * A beat track's period: the median interval between its beats, seconds.
 * Parameter beats: The beats, at least two, in order.
 * Returns: The period.
 */
export function walkCadencePeriod(beats: readonly number[]): number {
  const intervals: number[] = beats
    .slice(1)
    .map((b: number, i: number): number => b - beats[i]!)
    .sort((a: number, b: number): number => a - b);
  return intervals[intervals.length >> 1]!;
}
