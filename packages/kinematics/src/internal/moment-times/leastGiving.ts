import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentGiving } from "./IMomentGiving";
import type { IMomentRing } from "./IMomentRing";
import { relaxMoments } from "./relaxMoments";

/**
 * The least giving at which no ring asks for more than nothing.
 *
 * Every ring asks for `least - giving * share` seconds, a line that falls. The greatest
 * of finitely many such lines has its zero where one of them has it, and Newton's
 * method steps from ring to ring until it stands on it.
 *
 * @param times Seconds, raised in place. Every edge holds in them afterwards.
 * @param slack Seconds by which an edge may be short.
 * @reference N. E. Young, R. E. Tarjan, J. B. Orlin, "Faster Parametric Shortest Path and Minimum Balance Algorithms", Networks 21, 1991, 205-221, arXiv:cs/0205041, sections 2 and 4: the least giving as the greatest ratio of a ring. Departure: Newton's method on that ratio in place of the parametric tree.
 */
export function leastGiving(
  edges: readonly IMomentEdge[],
  times: Float64Array,
  slack: number,
): IMomentGiving {
  const leaving: IMomentEdge[][] = Array.from(times, (): IMomentEdge[] => []);
  for (const edge of edges) leaving[edge.from].push(edge);
  let giving: number = 0;
  let last: IMomentRing | null = null;
  for (;;) {
    const ring: IMomentRing | null = relaxMoments(
      leaving,
      giving,
      times,
      slack,
    );
    const fine = times.every((second) => leastGiving.slackOf(second) <= slack);
    if (ring === null) return { giving, ring: last, fine };
    if (ring.share === 0) return { giving: Infinity, ring, fine };
    const more: number = ring.least / ring.share;
    if (more <= giving) return { giving, ring, fine: false };
    giving = more;
    last = ring;
  }
}

export namespace leastGiving {
  /** Eight rounding steps of a double must fit into the slack. */
  export function slackOf(second: number): number {
    return Math.abs(second) * (8 * Number.EPSILON);
  }
}
