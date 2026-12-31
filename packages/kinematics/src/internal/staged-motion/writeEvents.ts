import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedEvent,
} from "@automovie/interface";

import { pushedBodies } from "../least-work/pushedBodies";
import { addressKey } from "../staging-reading/addressKey";
import type { ReportFinding } from "./ReportFinding";
import { beforeCut } from "./beforeCut";
import { meetsAtCut } from "./meetsAtCut";
import { namedBodies } from "./namedBodies";
import { orderEvents } from "./orderEvents";
import { spanOf } from "./spanOf";

/**
 * Write what happens at single moments, in order of time: the impacts that were found,
 * and everything that follows from the schedule.
 *
 * A statement that lasts begins and ends. One that lasts to the end of the staging, or
 * goes on where the motion ends earlier, has no end, because nothing ends there but the
 * motion. A statement that changes a body, and a body that comes or goes meanwhile, give a
 * change. An impulse begins at one moment and changes the outgoing rate
 * of the bodies it pushes. Where a relation begins or ends is not known here.
 *
 * @param interval The time of the motion.
 * @param numbers Number of each statement among the written relations, -1 for others.
 */
export function writeEvents(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
  { start, end }: IAutoMovieMotionInterval,
  impacts: readonly IAutoMovieStagedEvent[],
  numbers: Int32Array,
  report: ReportFinding,
): readonly IAutoMovieStagedEvent[] {
  const nothing = { normal: null, point: null, impulse: null, speed: null };
  const events: IAutoMovieStagedEvent[] = [];
  let sources: Map<string, number> | undefined;
  let changed: Map<number, Set<number>> | undefined;
  for (const [number, one] of staging.statements.entries()) {
    const { address, statement: { type }, from, to, cuts } = one;
    // Nothing happens at a statement whose begin never comes.
    if (from < 0) continue;
    const relation: number = numbers[number]!;
    const add = (
      second: number,
      kind: IAutoMovieStagedEvent["kind"],
      bodies: Int32Array,
    ): void => {
      events.push({
        second,
        statement: address,
        kind,
        bodies,
        relation,
        ...nothing,
      });
    };
    const single: boolean = from === to;
    const second: number = schedule.seconds[from]!;
    if (type === "instant") {
      if (second >= start && second <= end && beforeCut(one, schedule.seconds, second))
        add(second, "instant", new Int32Array(0));
      continue;
    }
    const changes: boolean = type === "replace" ||
      type === "set" ||
      type === "lock" ||
      type === "cut" ||
      type === "shape";
    if (single) {
      if (one.statement.type === "influence" && one.statement.law.type === "impulse") {
        // The axes of the impulse name a reference, not another recipient.
        // A cut at the impulse cancels it before the outgoing span begins.
        if (second >= start && second < end && beforeCut(one, schedule.seconds, second))
          add(second, "begin", Int32Array.from(new Set(pushedBodies(one))));
        continue;
      }
      if (!changes || second < start || second > end ||
        !beforeCut(one, schedule.seconds, second))
        continue;
      const bodies = namedBodies(one);
      changed ??= new Map();
      const named = changed.get(from) ?? new Set<number>();
      for (const body of bodies) named.add(body);
      changed.set(from, named);
      add(second, "change", bodies);
      continue;
    }
    const span: IAutoMovieMotionInterval | null = spanOf(
      schedule,
      from,
      to,
      cuts,
      end,
    );
    if (!span) continue;
    const bodies: Int32Array = namedBodies(one);
    add(span.start, changes ? "change" : "begin", bodies);
    if (
      [to, ...cuts].some((moment) => moment !== 1 && schedule.seconds[moment] === span.end)
    )
      add(span.end, changes ? "change" : "end", bodies);
  }
  for (const [number, body] of staging.bodies.entries()) {
    const span: IAutoMovieMotionInterval | null = spanOf(
      schedule,
      body.from,
      body.to,
      [],
      end,
    );
    if (!span) continue;
    for (
      const [moment, second] of
      [[body.from, span.start], [body.to, span.end]] as const
    )
      if (second > start && second < end && !changed?.get(moment)?.has(number))
        events.push({
          second, statement: staging.moments[moment]!.statement ?? { path: [], passes: [] }, kind: "change",
          bodies: Int32Array.of(number), relation: -1, ...nothing,
        });
  }
  for (const [index, impact] of impacts.entries())
    if (
      impact.kind === "impact" &&
      impact.second >= start &&
      impact.second <= end
    ) {
      if (sources === undefined) {
        sources = new Map();
        for (const [number, one] of staging.statements.entries()) {
          // An omitted relation has no number but can still cancel an impact.
          if (numbers[number]! >= 0 || one.cuts.length > 0)
            sources.set(addressKey(one.address), number);
        }
      }
      const source = sources.get(addressKey(impact.statement));
      if (source !== undefined) {
        const declared = staging.statements[source]!;
        const accepts = declared.statement.type === "meeting" ? meetsAtCut : beforeCut;
        if (!accepts(declared, schedule.seconds, impact.second)) continue;
      }
      events.push({ ...impact, relation: source === undefined ? -1 : numbers[source]! });
    } else
      report({
        kind: "conflict", segments: ["events", index], value: impact.second, expected: `An impact from ${start} to ${end} s`,
        reason: `An event of the kind ${impact.kind} at ${impact.second} s is given and left out, because only impacts of this motion are taken.`,
        fix: "Give impacts alone. All other events follow from the schedule.",
      });
  return events.sort(orderEvents);
}
