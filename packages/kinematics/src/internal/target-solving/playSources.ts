import { AutoMovieGeometryPriorityQueueOperations } from "@automovie/geometry";

/**
 * The latest change to each source that can reach this reader. A path can carry a
 * change only up to the earliest limit on it. Take the path with the latest such
 * limit first, so that each reachable body gives its sources once, even in cycles.
 *
 * @param direct Limits on immediate dependencies by reader, absent for no dependencies.
 * @param all Readers of a measure that can depend on the entire motion.
 */
export function playSources(
  direct: readonly (ReadonlyMap<number, number> | undefined)[],
  all: ReadonlySet<number>,
  body: number,
): ReadonlyMap<number, number> {
  const limits = new Map([[body, Infinity]]);
  type Entry = { readonly source: number; readonly until: number };
  const ready = AutoMovieGeometryPriorityQueueOperations.createBinaryMinHeap<Entry>((a, b) => a.until > b.until);
  ready.push({ source: body, until: Infinity });
  while (ready.size()) {
    const { source, until } = ready.pop();
    if (until !== limits.get(source)) continue;
    if (all.has(source)) {
      // No waiting path can improve on this bound.
      for (let i = 0; i < direct.length; ++i)
        if ((limits.get(i) ?? -Infinity) < until) limits.set(i, until);
      break;
    }
    const row = direct[source];
    if (!row) continue;
    for (const [other, limit] of row) {
      const via = Math.min(limit, until);
      if (via <= (limits.get(other) ?? -Infinity)) continue;
      limits.set(other, via);
      ready.push({ source: other, until: via });
    }
  }
  return limits;
}
