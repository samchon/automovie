/**
 * Find the first key time that is no number from zero on or not later than the one
 * before, or -1 for an ordered clock.
 */
export function findUnorderedGltfKeyframe(times: readonly number[]): number {
  for (let index: number = 0; index < times.length; ++index) {
    const time: number = times[index]!;
    const ordered: boolean =
      time >= 0 &&
      time < Infinity &&
      (index === 0 || time > times[index - 1]!);
    if (!ordered) return index;
  }
  return -1;
}
