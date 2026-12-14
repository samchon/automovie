/**
 * Count shared-clock intervals without allocating a hostile-sized grid.
 */
export function clearanceIntervalCount(
  duration: number,
  sampleRate: number,
): number | null {
  const frames: number = Math.max(1, Math.ceil(duration * sampleRate));
  if (frames > Number.MAX_SAFE_INTEGER) return null;
  return Math.min(duration, (frames - 1) / sampleRate) === duration
    ? frames - 1
    : frames;
}
