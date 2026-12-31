import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { IBodyCurves } from "./IBodyCurves";
import type { IHeldSpan } from "./IHeldSpan";
import { holdsAt } from "./holdsAt";
import { writtenCurves } from "./writtenCurves";

/**
 * Cut an interval where a body or one that carries it changes its holder. The seconds in
 * which the body does not exist are left out.
 *
 * An interval without length has a span for each side of its second, because another
 * placement may hold on each. Placements are ordered and disjoint. Prepare only the
 * entries reached by the search, once for all the bodies in this request.
 */
export function heldSpans(
  motion: IAutoMovieStagedMotion,
  interval: IAutoMovieMotionInterval,
): (body: number) => readonly IHeldSpan[] {
  const prepared: Map<number, IPreparedBody> = new Map();
  return (body) => interval.start < interval.end
    ? during(body, interval, ["right", "left"])
    : (["left", "right"] as const).flatMap((side) =>
        during(body, interval, [side, side]),
      );

  function during(
    body: number,
    { start, end }: IAutoMovieMotionInterval,
    sides: IHeldSpan["sides"],
  ): readonly IHeldSpan[] {
    const { placements } = motion.bodies[body]!;
    const spans: IHeldSpan[] = [];
    let indexOfBody: IPreparedBody | undefined = prepared.get(body);
    if (indexOfBody === undefined) {
      indexOfBody = { times: [], entries: [] };
      prepared.set(body, indexOfBody);
    }
    const { times, entries } = indexOfBody;
    // A point belongs to one side throughout the carrier chain. A span instead
    // intersects the open interiors, with a right and a left limit at its ends.
    const point: boolean = sides[0] === sides[1];
    let first: number = 0;
    let past: number = placements.length;
    while (first < past) {
      const mid: number = Math.floor((first + past) / 2);
      times[mid] ??= placements[mid]!.interval;
      const cut: IAutoMovieMotionInterval = times[mid];
      if (point ? cut.end < start : cut.end <= start) first = mid + 1;
      else past = mid;
    }
    for (let index: number = first; index < placements.length; ++index) {
      times[index] ??= placements[index]!.interval;
      const cut: IAutoMovieMotionInterval = times[index]!;
      if (point ? cut.start > end : cut.start >= end) break;
      const part: IAutoMovieMotionInterval = point
        ? { start, end }
        : { start: Math.max(start, cut.start), end: Math.min(end, cut.end) };
      if (point ? !holdsAt(cut, start, sides[0]) : part.start >= part.end)
        continue;
      entries[index] ??= writtenCurves(motion, body, placements[index]!);
      const curves: IBodyCurves = entries[index]!;
      if (curves.carrier < 0)
        spans.push({ interval: part, sides, chain: [curves] });
      else
        for (const span of during(curves.carrier, part, sides))
          spans.push({ ...span, chain: [...span.chain, curves] });
    }
    return spans;
  }
}

interface IPreparedBody {
  readonly times: IAutoMovieMotionInterval[];
  readonly entries: IBodyCurves[];
}
