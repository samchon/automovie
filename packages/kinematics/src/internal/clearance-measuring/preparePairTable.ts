import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { existenceEdges } from "../motion-measuring/existenceEdges";
import type { IPairMeeting } from "../staging-reporting/IPairMeeting";
import type { ISolidUnit } from "../staging-reporting/ISolidUnit";
import type { ITouch } from "../staging-reporting/ITouch";
import { containsUnit } from "../staging-reporting/containsUnit";
import { findMeetings } from "../staging-reporting/findMeetings";
import { findTouches } from "../staging-reporting/findTouches";
import { groupBodies } from "../staging-reporting/groupBodies";
import { movesLink } from "../staging-reporting/movesLink";
import { pairLaw } from "../staging-reporting/pairLaw";
import { splitSolids } from "../staging-reporting/splitSolids";
import type { IPairTable } from "./IPairTable";

/**
 * Prepare what every pair of a motion has to keep.
 *
 * The time is cut wherever what exists, what holds it or what a pair has to keep can change. The
 * begin and the end of each touch are such cuts, because another way may lead there and not away.
 *
 * @param rigs What the rig of each body states between its own solids.
 * @param edges Further seconds at which the time is cut.
 */
export function preparePairTable(
  context: IMeasureContext,
  rigs: readonly (readonly AutoMovieKinematicsClearanceMeasuring.IRule[])[],
  edges: readonly number[] = [],
): IPairTable {
  const { motion, staging } = context;
  const meetings: readonly IPairMeeting[] = findMeetings(context);
  const onlyMeetings = staging.staging.clearance === null && rigs.every((rules) => rules.length === 0);
  const touches: readonly ITouch[] = findTouches(context);
  const all: readonly ISolidUnit[] = staging.bodies.flatMap(({ rig }, body) => {
    const sets = meetings.flatMap(({ a, b }) => [...a.parts, ...b.parts]).filter((
      part,
    ) => part.body === body).map(
      ({ solids }) => [...solids],
    );
    const rules = rigs[body]!.flatMap(({ a, b }) => [a.solids, b.solids]);
    return splitSolids(
      body,
      rig,
      [...sets, ...rules].filter(({ length }) => length > 0),
    );
  });
  return {
    all,
    meetings,
    times: cutTimes(),
    moves: motion.bodies.map(({ rig }, body) =>
      rig.links.some((_, link) => movesLink(motion, body, link)),
    ),
    during: ({ start, end }) => {
      const second: number = start + (end - start) / 2;
      const isNow = (interval: IAutoMovieMotionInterval): boolean => interval.start <= second && second <= interval.end;
      const present: readonly number[] = [...motion.bodies.keys()].filter(
        (body) => motion.bodies[body]!.exists.some(isNow),
      );
      const rules: Parameters<typeof pairLaw>[0] = {
        staging,
        rigs,
        second,
        touches: touches.filter(({ interval }) => isNow(interval)),
        meetings: meetings.filter(({ interval }) => isNow(interval)).map(
          (one) => ({
            ...one,
            bodiesA: groupBodies(context, one.a, second, "right"),
            bodiesB: groupBodies(context, one.b, second, "right"),
          }),
        ),
      };
      const units = all.filter(({ body }) => present.includes(body));
      return {
        present,
        units,
        ...(onlyMeetings ? { candidates: () => indexMeetings(units, rules.meetings) } : {}),
        lawOf: (a, b) => {
          const law = pairLaw(rules, a, b);
          if (
            law !== null &&
            typeof law !== "string" &&
            law.statement === -1 &&
            law.type === "solid" &&
            staging.staging.clearance === null &&
            !hasRigRule(rigs, a, b)
          )
            return a.body === b.body ? null : "clearance";
          return law;
        },
      };
    },
  };

  function cutTimes(): readonly IAutoMovieMotionInterval[] {
    const { start, end } = motion.interval;
    const ends = (interval: IAutoMovieMotionInterval): readonly number[] => [
      interval.start,
      interval.end,
    ];
    const cuts: readonly number[] = [
      ...edges,
      ...motion.bodies.flatMap((body) => [...existenceEdges(body), ...body.placements.flatMap((
        { interval },
      ) => ends(interval))]),
      ...meetings.flatMap(({ interval }) => ends(interval)),
      ...touches.flatMap(({ core, interval }) => [...ends(interval), ...ends(core)]),
      // What a body carries belongs to its group, and changes with the relations.
      ...(meetings.length > 0 ? motion.relations.flatMap(({ interval }) => ends(interval)) : []),
    ];
    const inside: readonly number[] = [...new Set(cuts)].filter((cut) => cut > start && cut < end).sort(
      (a, b) => a - b,
    );
    const borders: readonly number[] = [start, ...inside, end];
    return borders.slice(1).map((to, index) => ({
      start: borders[index]!,
      end: to,
    }));
  }
}

/**
 * Without a shared gap or rig rules, touches alone cannot impose a gap. Only meetings
 * other than passages can. Keep both directions and let the full law decide precedence.
 * Each side shares one list, so even two large groups need no table of their product.
 */
function indexMeetings(
  units: readonly ISolidUnit[],
  meetings: Parameters<typeof pairLaw>[0]["meetings"],
): (unit: number) => readonly number[] {
  const rows = new Map<number, number[][]>();
  const append = (from: number[], to: number[]): void => {
    if (to.length === 0) return;
    for (const index of from) {
      const lists = rows.get(index);
      if (lists === undefined) rows.set(index, [to]);
      else lists.push(to);
    }
  };
  for (const { a, b, bodiesA, bodiesB, law } of meetings) {
    if (law.type === "pass") continue;
    const first: number[] = [];
    const second: number[] = [];
    for (let index = 0; index < units.length; ++index) {
      const unit = units[index]!;
      if (containsUnit(a, bodiesA, unit)) first.push(index);
      if (containsUnit(b, bodiesB, unit)) second.push(index);
    }
    append(first, second);
    append(second, first);
  }
  return (unit) => {
    const lists = rows.get(unit);
    if (lists === undefined) return [];
    if (lists.length === 1) return lists[0]!;
    return [...new Set(lists.flat())].sort((a, b) => a - b);
  };
}

/** Whether a same-body pair has a declared rig relation covering both units. */
function hasRigRule(
  rigs: readonly (readonly AutoMovieKinematicsClearanceMeasuring.IRule[])[],
  a: ISolidUnit,
  b: ISolidUnit,
): boolean {
  if (a.body !== b.body) return false;
  const holds = (
    parts: AutoMovieKinematicsClearanceMeasuring.IParts,
    unit: ISolidUnit,
  ): boolean =>
    parts.links.includes(unit.link) ||
    unit.numbers.every((number) => parts.solids.includes(number));
  for (const rule of rigs[a.body]!)
    if (
      (holds(rule.a, a) && holds(rule.b, b)) ||
      (holds(rule.a, b) && holds(rule.b, a))
    )
      return true;
  return false;
}
