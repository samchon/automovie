/**
 * The first index a ring's anchor qualifies at, from `start` round the ring
 * of `K` anchors in the direction `step`, each anchor read at most once: a
 * ring none of whose anchors qualifies is refused, where a scan that only
 * stopped on a qualifying anchor would circle it without end.
 */
export function humanConicSectionAround(
  start: number,
  K: number,
  step: 1 | -1,
  qualifies: (j: number) => boolean,
  owner: string,
): number {
  let j: number = start;
  for (let read: number = 0; read < K; read++) {
    if (qualifies(j)) return j;
    j = (j + step + K) % K;
  }
  throw new Error(`${owner}: no anchor of the ring of ${K} qualifies`);
}
