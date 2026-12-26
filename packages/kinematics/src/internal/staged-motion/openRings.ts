import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
} from "@automovie/interface";

import type { ReportFinding } from "./ReportFinding";
import { listHolders } from "./listHolders";
import { overlaps } from "./overlaps";

/**
 * Open each ring of bodies that hold each other, so that all of them have a place.
 *
 * The last body of the ring, counted from the first in the staging along the holders, is
 * placed in the world by the numbers that its holder would have carried. The others follow
 * it as they are stated.
 */
export function openRings(
  interval: IAutoMovieMotionInterval,
  bodies: readonly IAutoMovieStagedBody[],
  report: ReportFinding,
): IOpened {
  let open: readonly IAutoMovieStagedBody[] = bodies;
  for (;;) {
    let found: { readonly part: IAutoMovieMotionInterval; readonly ring: readonly number[] } | undefined;
    const holdings: IOpened["holdings"] = listHolders(interval, open);
    for (const { part, holders } of holdings) {
      const ring: readonly number[] | null = findRing(holders);
      if (!ring) continue;
      found = { part, ring };
      break;
    }
    if (!found) return { bodies: open, holdings };
    const { part, ring } = found;
    const last: number = ring[ring.length - 1]!;
    report({
      kind: "cycle",
      segments: ["bodies", ring[0]!],
      value: ring,
      expected: "A body of the ring in the frame of the world",
      reason: `From ${part.start} s on each of ${ring.map((body) => bodies[body]!.id).join(", ")} is placed by the next one, so ${bodies[last]!.id} is placed in the world.`,
      fix: "State the root of one of them in the frame of the world there.",
    });
    open = open.map((body, number) => (number !== last ? body : {
      ...body,
      placements: body.placements.flatMap((one) => {
        if (!overlaps(one.interval, part)) return [one];
        const from: number = Math.max(one.interval.start, part.start);
        const to: number = Math.min(one.interval.end, part.end);
        const pieces: IAutoMovieStagedBody["placements"][number][] = [];
        if (one.interval.start < from)
          pieces.push({ ...one, interval: { start: one.interval.start, end: from } });
        pieces.push({
          type: "free",
          interval: { start: from, end: to },
          place: one.place,
          attitude: one.attitude,
        });
        if (to < one.interval.end)
          pieces.push({ ...one, interval: { start: to, end: one.interval.end } });
        return pieces;
      }),
    }));
  }
}

/** Bodies none of which holds itself over others. */
interface IOpened {
  readonly bodies: readonly IAutoMovieStagedBody[];

  /** Which body holds each of them in each part of the time. */
  readonly holdings: ReturnType<typeof listHolders>;
}

/** The bodies of the first ring, each held by the next one and the last by the first. */
function findRing(holders: readonly number[]): readonly number[] | null {
  const visited: Set<number> = new Set();
  for (const number of holders.keys()) {
    const chain: number[] = [];
    for (let body: number = number; body >= 0; body = holders[body]!) {
      if (chain.includes(body)) return chain.slice(chain.indexOf(body));
      if (visited.has(body)) break;
      visited.add(body);
      chain.push(body);
    }
  }
  return null;
}
