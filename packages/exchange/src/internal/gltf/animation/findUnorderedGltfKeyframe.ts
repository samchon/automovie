/**
 * Find the first key time that is negative or not later than the one before, or -1 for
 * an ordered clock.
 */
export function findUnorderedGltfKeyframe(times: readonly number[]): number {
  return times.findIndex((time: number, index: number): boolean =>
    index === 0 ? time < 0 : time <= times[index - 1]!,
  );
}
