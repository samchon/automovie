import type {
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingInstant,
  IAutoMovieStagingPredicate,
} from "@automovie/interface";

import { searchLeast } from "../condition-judging/searchLeast";
import { resolveMeasures } from "../motion-measuring/resolveMeasures";
import type { IReportBasis } from "./IReportBasis";
import { nameMoment } from "./nameMoment";
import { prepareInstants } from "./prepareInstants";
import { untestedAnswer } from "./untestedAnswer";
import { writeAnswers } from "./writeAnswers";

/**
 * Tell whether a moment has a second that keeps its bounds, and by how much a wished time
 * gave way.
 *
 * An event that never came has the least miss of what it waited for, over the time in which
 * it could have come.
 */
export function answerInstant(
  { context, missedEvents, instants }: Pick<IReportBasis, "context" | "missedEvents" | "instants">,
  number: number,
): readonly IAutoMovieStagingAnswer[] {
  const { motion, schedule: { seconds }, staging } = context;
  const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
  const { at, bounds = [] } = resolved.statement as AutoMovieResolvedNumbers<IAutoMovieStagingInstant>;
  const second: number = resolved.from < 0 ? Infinity : seconds[resolved.from]!;
  const { durations: own, misses: missed, events } = (instants ?? prepareInstants(context, missedEvents))(
    number,
  );
  if (second === Infinity) {
    const waits: IAutoMovieResolvedDuration | undefined = own.find(({ from }) =>
      seconds[from] === Infinity,
    );
    if (at?.type !== "event")
      return [untestedAnswer(motion.interval, null, waits ? nameMoment(staging, waits.from) : "second of this moment")];
    // The moment behind which it counts stands before those of its bounds.
    const after: number = at.after === undefined
      ? 0
      : resolved.moments[resolved.moments.length - bounds.length - 1]!;
    if (after < 0 || seconds[after] === Infinity)
      return [untestedAnswer(motion.interval, null, nameMoment(staging, after))];
    const start: number = Math.max(motion.interval.start, seconds[after]!);
    let end = motion.interval.end;
    for (const { from, most, to } of own)
      if (to === resolved.from) end = Math.min(end, seconds[from]! + most);
    if (!(start <
      end))
      return [untestedAnswer(motion.interval, null, `time behind ${nameMoment(staging, after)}`)];
    // A failed condition on the schedule alone misses the whole time. A numerical
    // judgement gives the worst miss, whereas the report needs the least.
    if (events.some((interval) =>
      interval.start === start && interval.end === end,
    ) && onSchedule(at.that))
      return [{
        interval: { start, end }, part: null, worst: start,
        outcome: { type: "nearest", remains: { value: end - start, unit: "s" }, against: [] },
      }];
    const { predicate, readers } = resolveMeasures(resolved, seconds);
    return writeAnswers(null, [
      searchLeast(context, readers, predicate!, { start, end }),
    ]);
  }

  let value = at?.type === "second" ? Math.abs(second - at.second) : 0;
  for (const { from, least, most, to } of own) {
    if (seconds[from] === Infinity || seconds[to] === Infinity) continue;
    const lasts = seconds[to]! - seconds[from]!;
    value = Math.max(value, least - lasts, lasts - most);
  }
  const remains = { value, unit: "s" } as const;
  return [
    {
      interval: { start: second, end: second }, part: null, worst: second,
      outcome: value <= staging.staging.tolerance.time ? { type: "met", remains, by: "proof" } : { type: "nearest", remains, against: [] },
    },
    ...missed.map((
      { by, duration },
    ): IAutoMovieStagingAnswer => {
      const { from, to } = staging.durations[duration]!;
      return {
        interval: { start: Math.min(seconds[from]!, seconds[to]!), end: Math.max(seconds[from]!, seconds[to]!) }, part: "prefers", wish: true, worst: seconds[to]!,
        outcome: { type: "nearest", remains: { value: by, unit: "s" }, against: [] },
      };
    }),
  ];
}

/** Whether corrections to the played motion can leave every leaf untouched by construction. */
function onSchedule(
  predicate: AutoMovieResolvedNumbers<IAutoMovieStagingPredicate>,
): boolean {
  switch (predicate.type) {
    case "active":
    case "after":
      return true;
    case "not":
      return onSchedule(predicate.of);
    case "any":
    case "all":
      return predicate.of.every(onSchedule);
    case "taken":
    case "within":
      return false;
  }
}
