import type { IAutoMovieResolvedDuration } from "@automovie/interface";

import type { IMomentEdge } from "./IMomentEdge";

/**
 * The bound of a ring without which the times are found, or `null` when it has none.
 *
 * First come the limits of a rig and what was found behind the declared durations, because every
 * declared second counts before them, that of the end included. Then that something ends within
 * the staging: what does not fit before the end goes on after it. Then what an author stated, then
 * what moments at a share ask of the times around them, and last what the staging itself needs,
 * such as an end after its begin. Of two alike it is the one that stands later in the list.
 *
 * @param edges Bounds of the ring. The floor under a moment is none that can be left out.
 * @param declared How many of the durations are declared. Those behind them were found.
 */
export function yieldingEdge(
  durations: readonly IAutoMovieResolvedDuration[],
  edges: readonly IMomentEdge[],
  declared: number,
): IMomentEdge | null {
  const rankOf = ({ duration, tail }: IMomentEdge): number => {
    if (duration < -1) return 1;
    const { statement, limit, from, to }: IAutoMovieResolvedDuration = durations[duration];
    if (limit !== null || duration >= declared) return 4;
    if (statement !== null) return 2;
    return to === 1 && tail === from ? 3 : 0;
  };
  const numberOf = ({ duration }: IMomentEdge): number => duration < -1
    ? -2 - duration
    : duration;
  let found: IMomentEdge | null = null;
  for (const edge of edges) {
    if (edge.duration === -1) continue;
    const more: number = found === null
      ? 1
      : rankOf(edge) - rankOf(found) || numberOf(edge) - numberOf(found);
    if (more > 0) found = edge;
  }
  return found;
}
