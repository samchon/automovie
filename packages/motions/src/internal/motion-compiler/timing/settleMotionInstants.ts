import type { IMotionInstants } from "./IMotionInstants";
import type { IMotionSpan } from "./IMotionSpan";

/**
 * Settle the earliest second of every instant that follows an opening.
 *
 * Spans that share an instant agree on the latest of the seconds they ask for,
 * so two hands sent together arrive together. The spans form a simple temporal
 * network, whose earliest schedule is the longest path from its opening
 * (Dechter, Meiri and Pearl 1991, Artificial Intelligence 49:61).
 *
 * Each round relaxes every span, and one more change after as many rounds as
 * there are instants shows a cycle: SciPy `_bellman_ford_directed`
 * (`scipy/sparse/csgraph/_shortest_path.pyx` at 2bba266f, BSD-3-Clause), with
 * the comparison reversed for the longest path.
 *
 * @param opening The instant at second 0.
 * @param spans The least times between instants.
 * @returns The seconds of the instants the opening leads to.
 */
export function settleMotionInstants(
  opening: string,
  spans: readonly IMotionSpan[],
): IMotionInstants {
  const times: Map<string, number> = new Map([[opening, 0]]);
  const count: number = new Set(
    spans.flatMap(({ from, to }: IMotionSpan): string[] => [from, to]),
  ).add(opening).size;
  for (let round: number = 0; round < count; ++round) {
    let late: string | undefined;
    for (const { from, to, seconds } of spans) {
      const start: number | undefined = times.get(from);
      if (start === undefined) continue;
      const end: number | undefined = times.get(to);
      if (end !== undefined && end >= start + seconds) continue;
      times.set(to, start + seconds);
      late = to;
    }
    if (late === undefined) return { times };
    if (round === count - 1) return { times, cycle: late };
  }
  return { times };
}
