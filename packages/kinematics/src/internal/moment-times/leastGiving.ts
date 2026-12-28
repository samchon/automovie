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
  if (edges.length === 0) {
    const fine: boolean = times.every((second) => leastGiving.slackOf(second) <= slack);
    return { giving: 0, ring: null, fine };
  }
  const seen: Uint8Array = new Uint8Array(times.length);
  for (const edge of edges) {
    seen[edge.from] = 1;
    seen[edge.to] = 1;
  }
  const active: number[] = [];
  const dense: Int32Array = new Int32Array(times.length).fill(-1);
  for (let i: number = 0; i < times.length; ++i) {
    if (seen[i] === 0) continue;
    dense[i] = active.length;
    active.push(i);
  }
  const isCompact: boolean = active.length < times.length;
  const localTimes: Float64Array = isCompact
    ? Float64Array.from(active, (index: number): number => times[index]!)
    : times;
  const leaving: IMomentEdge[][] = Array.from(localTimes, (): IMomentEdge[] => []);
  const restore = (ring: IMomentRing | null): IMomentRing | null =>
    ring === null || !isCompact
      ? ring
      : {
          ...ring,
          edges: ring.edges.map((edge: IMomentEdge): IMomentEdge => ({
            ...edge,
            from: active[edge.from]!,
            to: active[edge.to]!,
          })),
        };
  if (isCompact) {
    for (const edge of edges) {
      const from: number = dense[edge.from]!;
      const to: number = dense[edge.to]!;
      leaving[from]!.push({ ...edge, from, to });
    }
  } else {
    for (const edge of edges) leaving[edge.from]!.push(edge);
  }
  let giving: number = 0;
  let last: IMomentRing | null = null;
  for (;;) {
    const ring: IMomentRing | null = relaxMoments(
      leaving,
      giving,
      localTimes,
      slack,
    );
    const fine = localTimes.every((second) => leastGiving.slackOf(second) <= slack);
    if (ring === null) {
      if (isCompact)
        for (let i: number = 0; i < active.length; ++i) times[active[i]!] = localTimes[i]!;
      return { giving, ring: restore(last), fine };
    }
    if (ring.share === 0) {
      if (isCompact)
        for (let i: number = 0; i < active.length; ++i) times[active[i]!] = localTimes[i]!;
      return { giving: Infinity, ring: restore(ring), fine };
    }
    const more: number = ring.least / ring.share;
    if (more <= giving) {
      if (isCompact)
        for (let i: number = 0; i < active.length; ++i) times[active[i]!] = localTimes[i]!;
      return { giving, ring: restore(ring), fine: false };
    }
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
