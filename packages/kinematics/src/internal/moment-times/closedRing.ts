import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentRing } from "./IMomentRing";

/**
 * The closed chain among the edges that raised each moment last, or `null`.
 *
 * Of several, the one that has to give way most. One that cannot give way stands above
 * all others.
 */
export function closedRing(
  causes: readonly (IMomentEdge | null)[],
): IMomentRing | null {
  const seen: Int32Array = new Int32Array(causes.length).fill(-1);
  let worst: IMomentRing | null = null;
  for (let start: number = 0; start < causes.length; ++start) {
    let at: number = start;
    let cause: IMomentEdge | null = causes[at];
    while (cause !== null && seen[at] === -1) {
      seen[at] = start;
      at = cause.from;
      cause = causes[at];
    }
    if (cause === null || seen[at] !== start) continue;
    const edges: IMomentEdge[] = [];
    let least: number = 0;
    let share: number = 0;
    const close: number = at;
    do {
      const edge: IMomentEdge = causes[at] as IMomentEdge;
      edges.push(edge);
      least += edge.least;
      share += edge.share;
      at = edge.from;
    } while (at !== close);
    if (worst === null || least * worst.share > worst.least * share)
      worst = { edges: edges.reverse(), least, share };
  }
  return worst;
}
