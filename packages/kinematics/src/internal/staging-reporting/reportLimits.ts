import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingReportLimit,
} from "@automovie/interface";

import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { cutSeconds } from "../least-work/cutSeconds";
import { meterSource } from "../motion-measuring/meterSource";
import type { IAskedLimit } from "./IAskedLimit";
import type { IReportBasis } from "./IReportBasis";
import type { ISourceQuestion } from "./ISourceQuestion";
import { answerSources } from "./answerSources";
import { ballLimits } from "./ballLimits";
import { carrierLimits } from "./carrierLimits";
import { clipTimes } from "./clipTimes";
import { compareTexts } from "./compareTexts";
import { coordinateLimits } from "./coordinateLimits";
import { couplingLimits } from "./couplingLimits";
import { findMeetings } from "./findMeetings";
import { findStatedMeetings } from "./findStatedMeetings";
import { loadLimits } from "./loadLimits";
import { prepareLoads } from "./prepareLoads";
import { untestedAnswer } from "./untestedAnswer";
import { withoutTimes } from "./withoutTimes";

/** Fields that a pair of bodies answers. */
const PAIRED: ReadonlySet<string> = new Set(["clearance", "margin"]);

/**
 * Read every limit of every rig again from the finished motion.
 *
 * Only what is exceeded, not decided or not tested is told, in order of body, part and time. A limit
 * that is kept is left out whether a bound or only its samples show it, as `limits` of the report
 * states.
 *
 * @param checked What the work before could not test and what it found missed. A limit that is
 * read here has its own answer, so only the others are told from there, and a miss where the reading
 * decided nothing.
 * @param effort Whether the report is asked for the strength of each coordinate. If not, nothing
 * is told of it, also not that it could not be tested.
 */
export function reportLimits(
  basis: IReportBasis,
  { untested, violations }: Required<Pick<AutoMovieKinematicsStagingReporting.IProps, "untested" | "violations">>,
  effort: boolean,
  passages?: Parameters<typeof findStatedMeetings>[2],
): readonly IAutoMovieStagingReportLimit[] {
  const { context } = basis;
  const { motion, staging, work } = context;
  const { time } = staging.staging.tolerance;
  const metered = (asked: readonly ISourceQuestion[]): readonly ISourceQuestion[] =>
    work ? asked.map((one) => ({ ...one, source: meterSource(one.source, work) })) : asked;
  const meetings = findStatedMeetings(context, findMeetings(context), passages);
  const intervals: IAutoMovieMotionInterval[][] = [];
  for (const { bodies, interval } of meetings)
    for (const body of bodies) (intervals[body] ??= []).push(interval);
  const checked: readonly IHanded[] = [
    ...untested.map(({ of, interval, missing, local }): IHanded => ({
      of,
      answer: untestedAnswer(interval, null, missing, local),
    })),
    ...violations.map((
      { of, interval, worst, remains, against = [] },
    ): IHanded => ({
      of,
      answer: { interval, part: null, outcome: { type: "nearest", remains, against }, worst },
    })),
  ];
  const byBody = new Map<string, IHanded[]>();
  for (const row of checked) {
    const { of } = row;
    if (of.type !== "limit" || PAIRED.has(of.field) || (!effort && of.field === "strength")) continue;
    const id = of.body;
    const list = byBody.get(id);
    if (list) list.push(row);
    else byBody.set(id, [row]);
  }
  // The limits of all bodies ask at the same seconds what the same contacts bear.
  const readers = prepareLoads(context);
  return motion.bodies.flatMap((body, number) => {
    const times: readonly IAutoMovieMotionInterval[] = clipTimes(body.exists, motion.interval);
    const stated: readonly IAutoMovieMotionInterval[] = intervals[number] ?? [];
    // Strengths weigh the links for the contact solve. Sites then need only the resulting forces.
    const loads: readonly IAskedLimit[] = loadLimits(context, number, stated, effort, undefined, readers);
    const asked: readonly IAskedLimit[] = [
      ...coordinateLimits(context, number),
      ...ballLimits(context, number),
      ...couplingLimits(context, number),
      ...carrierLimits(basis, number, stated, readers),
      ...loads.filter(({ field }) => field === "strength"),
      ...loads.filter(({ field }) => field !== "strength"),
    ];
    const read: readonly IAutoMovieStagingReportLimit[] = asked.flatMap((
      { any, ask, cuts, direction, field, kept, limit, part, without },
    ) => kept
      ? []
      : times
        .flatMap((one) => withoutTimes(one, without))
        .flatMap((one) => cutSeconds([], one, cuts).flatMap((end, index, all) => index === 0 ? [] : [{ start: all[index - 1]!, end }]))
        .flatMap((interval) => answerSources(direction, metered(ask(interval)), any, interval, "right", time, true))
        .filter(({ outcome }) => outcome.type !== "met")
        .map((answer): IAutoMovieStagingReportLimit => ({ limit: { type: "limit", body: body.id, part, field, limit }, answer })));
    const rows = byBody.get(body.id);
    const ofPart = new Map<string, IAutoMovieStagingReportLimit[]>();
    if (rows) {
      for (const limit of asked) ofPart.set(name(limit), []);
      for (const one of read)
        if (one.answer.outcome.type === "undecided") ofPart.get(name(one.limit))!.push(one);
    }
    const handed: readonly IAutoMovieStagingReportLimit[] = (rows ?? []).flatMap((
      { of, answer },
    ) => {
      if (of.type !== "limit") return [];
      const matching = ofPart.get(name(of));
      const isOpen = answer.outcome.type === "nearest" && matching?.some((
        { limit, answer: { interval, outcome } },
      ) =>
        outcome.type === "undecided" &&
        // A local peak rounded to an endpoint is not a second witness of that peak.
        !(outcome.local && answer.worst !== null &&
          of.limit.unit === limit.limit.unit && Object.is(of.limit.value, limit.limit.value) &&
          interval.start <= answer.worst && answer.worst <= interval.end) &&
        interval.start <= answer.interval.end && answer.interval.start <= interval.end);
      return isOpen || !matching ? [{ limit: of, answer }] : [];
    });
    return [...read, ...handed].sort((a, b) =>
      compareTexts(a.limit.part, b.limit.part) || a.answer.interval.start - b.answer.interval.start || compareTexts(a.limit.field, b.limit.field));
  });
}

/** A literal part name can itself contain a field separator. */
function name({ field, part }: Pick<IAskedLimit, "field" | "part">): string {
  return JSON.stringify([part, field]);
}

/** An answer that the last check gave. */
interface IHanded {
  readonly of: IAutoMovieStagingOpponent;
  readonly answer: IAutoMovieStagingAnswer;
}
