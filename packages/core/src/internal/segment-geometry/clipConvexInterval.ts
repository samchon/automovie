/**
 * Clip a segment to a convex region; undefined when it misses.
 *
 * Returns the `[entry, exit]` shares of `start` to `end` kept by every side
 * (Cyrus and Beck 1978). A side reads a signed distance that is negative
 * outside the region, so a segment only touching the region keeps one share
 * twice.
 */
export function clipConvexInterval<T>(
  sides: readonly ((point: T) => number)[],
  start: T,
  end: T,
): [number, number] | undefined {
  let entry: number = 0;
  let exit: number = 1;
  for (const side of sides) {
    const from: number = side(start);
    const to: number = side(end);
    if (from < 0 && to < 0) return undefined;
    if (from < 0) entry = Math.max(entry, from / (from - to));
    else if (to < 0) exit = Math.min(exit, from / (from - to));
    if (entry > exit) return undefined;
  }
  return [entry, exit];
}
