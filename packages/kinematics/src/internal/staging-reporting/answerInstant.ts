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
import { sameAddress } from "../motion-measuring/sameAddress";
import type { IReportBasis } from "./IReportBasis";
import { nameMoment } from "./nameMoment";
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
  { context, missedEvents }: Pick<IReportBasis, "context" | "missedEvents">,
  number: number,
): readonly IAutoMovieStagingAnswer[] {
  const { motion, schedule: { missed, seconds }, staging } = context;
  const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
  const { at, bounds = [] } = resolved.statement as AutoMovieResolvedNumbers<IAutoMovieStagingInstant>;
  const second: number = resolved.from < 0
    ? Infinity
    : seconds[resolved.from]!;
  const isOwn = ({ statement }: IAutoMovieResolvedDuration): boolean => statement !== null &&
    sameAddress(statement, resolved.address);
  const own: readonly IAutoMovieResolvedDuration[] = staging.durations.filter(
    isOwn,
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
    const latest: readonly number[] = own.filter(({ to }) => to === resolved.from).map((
      { from, most },
    ) => seconds[from]! + most);
    const start: number = Math.max(motion.interval.start, seconds[after]!);
    const end: number = Math.min(motion.interval.end, ...latest);
    if (!(start <
      end))
      return [untestedAnswer(motion.interval, null, `time behind ${nameMoment(staging, after)}`)];
    // A failed condition on the schedule alone misses the whole time. A numerical
    // judgement gives the worst miss, whereas the report needs the least.
    if (missedEvents?.some(({ statement, interval }) =>
      statement === number && interval.start === start && interval.end === end,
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

  const misses: readonly number[] = [
    at?.type === "second" ? Math.abs(second - at.second) : 0,
    ...own.flatMap(({ from, least, most, to }) => {
      if (seconds[from] === Infinity || seconds[to] === Infinity) return [];
      const lasts: number = seconds[to]! - seconds[from]!;
      return [least - lasts, lasts - most];
    }),
  ];
  const value: number = Math.max(...misses);
  const remains = { value, unit: "s" } as const;
  return [
    {
      interval: { start: second, end: second }, part: null, worst: second,
      outcome: value <= staging.staging.tolerance.time ? { type: "met", remains, by: "proof" } : { type: "nearest", remains, against: [] },
    },
    ...missed.filter(({ duration }) => isOwn(staging.durations[duration]!)).map((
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
function onSchedule(predicate: AutoMovieResolvedNumbers<IAutoMovieStagingPredicate>): boolean {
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
