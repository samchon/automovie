/**
 * Find the first key time that no clock can hold, that is negative or that is not later
 * than the one before, or -1 for an ordered clock.
 */
export function findUnorderedGltfKeyframe(times: readonly number[]): number {
  // Each comparison is stated so that a time which orders with nothing fails it.
  return times.findIndex((time: number, index: number): boolean =>
    !(time < Infinity && (index === 0 ? time >= 0 : time > times[index - 1]!)),
  );
}
