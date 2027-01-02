/**
 * Find the first key time that no clock can hold, that is negative or that is not later
 * than the one before, or -1 for an ordered clock.
 */
export function findUnorderedGltfKeyframe(times: readonly number[]): number {
  for (let index: number = 0; index < times.length; ++index) {
    const time: number = times[index]!;
    if (time < Infinity && (index === 0 ? time >= 0 : time > times[index - 1]!))
      continue;
    return index;
  }
  return -1;
}
