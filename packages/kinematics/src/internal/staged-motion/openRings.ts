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
  // Opening one ring only removes an edge. Other rings of this cut and all
  // the following cuts therefore keep their original order and membership.
  const released = new Map<number, IAutoMovieMotionInterval[]>();
  const holdings = listHolders(interval, bodies).map(({ part, holders }) => {
    const visited = new Set<number>();
    let changed: number[] | undefined;
    for (const number of holders.keys()) {
      if (visited.has(number)) continue;
      const chain: number[] = [];
      let body = number;
      while (body >= 0 && !visited.has(body)) {
        visited.add(body);
        chain.push(body);
        body = holders[body]!;
      }
      if (body < 0) continue;
      const first = chain.indexOf(body);
      if (first < 0) continue;
      const ring = chain.slice(first);
      const last = ring[ring.length - 1]!;
      report({
        kind: "cycle",
        segments: ["bodies", ring[0]!],
        value: ring,
        expected: "A body of the ring in the frame of the world",
        reason: `From ${part.start} s on each of ${ring.map((body) => bodies[body]!.id).join(", ")} is placed by the next one, so ${bodies[last]!.id} is placed in the world.`,
        fix: "State the root of one of them in the frame of the world there.",
      });
      (changed ??= [...holders])[last] = -1;
      const cuts = released.get(last);
      if (cuts) cuts.push(part);
      else released.set(last, [part]);
    }
    return { part, holders: changed ?? holders };
  });
  if (!released.size) return { bodies, holdings };
  const open = bodies.map((body, number) => {
    const cuts = released.get(number);
    if (!cuts) return body;
    let next = 0;
    const placements = body.placements.flatMap((one) => {
      if (next >= cuts.length || !overlaps(one.interval, cuts[next]!)) return [one];
      const pieces: IAutoMovieStagedBody["placements"][number][] = [];
      let start = one.interval.start;
      while (next < cuts.length && overlaps(one.interval, cuts[next]!)) {
        const part = cuts[next++]!;
        if (start < part.start)
          pieces.push({ ...one, interval: { start, end: part.start } });
        pieces.push({ type: "free", interval: part, place: one.place, attitude: one.attitude });
        start = part.end;
      }
      if (start < one.interval.end)
        pieces.push({ ...one, interval: { start, end: one.interval.end } });
      return pieces;
    });
    return { ...body, placements };
  });
  return { bodies: open, holdings };
}

/** Bodies none of which holds itself over others. */
interface IOpened {
  readonly bodies: readonly IAutoMovieStagedBody[];

  /** Which body holds each of them in each part of the time. */
  readonly holdings: ReturnType<typeof listHolders>;
}
