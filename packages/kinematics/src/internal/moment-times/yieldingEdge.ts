import type { IAutoMovieResolvedDuration } from "@automovie/interface";

import type { IMomentEdge } from "./IMomentEdge";

/**
 * The bound of a ring without which the times are found, or `null` when it has none.
 *
 * First comes the end of the staging: what does not fit before it goes on after it, and no
 * movement is squeezed for it. Then the limits of a rig, because a stated second counts before
 * them. Then what an author stated, then what moments at a share ask of the times around them,
 * and last what the staging itself needs, such as an end after its begin. Of two alike it is
 * the one that stands later in the list.
 *
 * @param edges Bounds of the ring. The floor under a moment is none that can be left out.
 */
export function yieldingEdge(
  durations: readonly IAutoMovieResolvedDuration[],
  edges: readonly IMomentEdge[],
): IMomentEdge | null {
  const rankOf = ({ duration, tail }: IMomentEdge): number => {
    if (duration < -1) return 1;
    const { statement, limit, from, to }: IAutoMovieResolvedDuration = durations[duration];
    if (limit !== null) return 3;
    if (statement !== null) return 2;
    return to === 1 && tail === from ? 4 : 0;
  };
  const numberOf = ({ duration }: IMomentEdge): number => duration < -1 ? -2 - duration : duration;
  let found: IMomentEdge | null = null;
  for (const edge of edges) {
    if (edge.duration === -1) continue;
    const more: number = found === null ? 1 : rankOf(edge) - rankOf(found) || numberOf(edge) - numberOf(found);
    if (more > 0) found = edge;
  }
  return found;
}
