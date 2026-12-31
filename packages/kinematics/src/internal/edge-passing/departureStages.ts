import type { IAutoMovieMotionInterval } from "@automovie/interface";
import type { AutoMoviePhysicsWaySearch } from "@automovie/physics";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { bodyOfLink } from "../frame-owners/bodyOfLink";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import type { IBreach } from "./IBreach";

/**
 * Ask each pair for its own margin. The same links may change law and
 * yielding side inside a departure. A stricter margin from a previous
 * attempt also ends at the next pose that fixes the yielding joints.
 */
export function departureStages(
  first: Int32Array,
  measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[],
  stages: readonly AutoMovieKinematicsClearanceMeasuring.IStage[],
  moved: ReadonlySet<number>,
  interval: IAutoMovieMotionInterval,
  own: readonly IBreach[],
): readonly AutoMoviePhysicsWaySearch.IStage[] {
  const key = (statement: number, a: number, b: number): string =>
    `${statement} ${Math.min(a, b)} ${Math.max(a, b)}`;
  const of = ({ statement, a, b }: Pick<IBreach, "statement" | "a" | "b">) =>
    key(statement, first[a.body]! + a.link, first[b.body]! + b.link);
  const gaps = new Map<string, IBreach[]>();
  const cuts = new Set<number>();
  for (const one of own) {
    const id = of(one);
    const list = gaps.get(id);
    if (list) list.push(one);
    else gaps.set(id, [one]);
    for (const second of [one.interval.start, one.interval.end])
      if (second > interval.start && second < interval.end) cuts.add(second);
  }
  // Neither end can move. Only the stage at that end may disregard its
  // already blocked pair, and only if this body is not asked to clear it.
  const blocked = new Map<string, IAutoMovieMotionInterval[]>();
  for (const { clearance: one, away } of measured) {
    if (!away || one.answer !== "below" ||
      ![interval.start, interval.end].some((second) => one.interval.start <= second && second <= one.interval.end))
      continue;
    const id = of(one);
    const list = blocked.get(id);
    if (list) list.push(one.interval);
    else blocked.set(id, [one.interval]);
  }
  const borders = [...cuts].sort((a, b) => a - b);
  const result: AutoMoviePhysicsWaySearch.IStage[] = [];
  let start = interval.start;
  let cut = 0;
  for (const { until, pairs } of stages)
    while (start < until) {
      const end = Math.min(until, borders[cut] ?? Infinity);
      if (end === borders[cut]) ++cut;
      const time = { start, end };
      result.push({
        until: end,
        pairs: pairs.flatMap(({ away, pair, statement }) => {
          if (
            !away || (!moved.has(bodyOfLink(first, pair.a)) && !moved.has(bodyOfLink(first, pair.b)))
          )
            return [];
          const id = key(statement, pair.a, pair.b);
          let asked = -Infinity;
          for (const one of gaps.get(id) ?? []) {
            if (!overlapInTime(one.interval, time)) continue;
            const { gap, least, yields } = one;
            asked = Math.max(asked, yields === -1 ? (gap + Math.min(least, gap)) / 2 : gap);
          }
          if (asked !== -Infinity) return [{ ...pair, gap: asked }];
          return blocked.get(id)?.some((span) => overlapInTime(span, time)) ? [] : [pair];
        }),
      });
      start = end;
    }
  return result;
}
