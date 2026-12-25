import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingReportRound,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { isEdge } from "../frame-moving/isEdge";
import { isRateLimit } from "../schedule-setting/isRateLimit";
import { needsTime } from "../schedule-setting/needsTime";
import type { ISpanWork } from "./ISpanWork";
import { isUnborne } from "./isUnborne";

type IViolation = AutoMovieKinematicsBaseChecking.IViolation;

/** How often the time between two of the first seconds of a span is divided. */
const HALVINGS: number = 3;

/** Least distance of a new second from both sides, as a share of the time between them. */
const ROOM: number = 1 / 4;

/** Least relative worst-miss drop required to justify another halving round. */
const PROGRESS: number = 0.05;

/**
 * Divide the times between solved seconds in which something is still missed.
 *
 * The new solve stands where most is missed, or as near to it as the room to both sides
 * allows. So a narrow miss is met by its first solve. The error of a cubic falls with the
 * fourth power of its time, so three divisions leave little of what it strays. They give at
 * most nine solved moments between two first seconds, both of these included. What is missed
 * after them is told.
 *
 * Each time gets one second at a check, whatever is missed in it. Another miss there is seen by the
 * next check, if that second has not taken it away.
 *
 * A miss at a solved second adds nothing, because the same solve would answer the same. Only a speed or
 * an acceleration that is too great there belongs to the cubic beside it, so that time is divided.
 *
 * @param ids The bodies of the staging by their numbers.
 */
export function halveSpan(
  work: ISpanWork,
  violations: readonly IViolation[],
  ids: readonly string[],
  weightOf: (violation: IViolation) => number = (violation) => violation.remains.value,
): IHalving {
  // Mostly the first and the last solve stand at the ends themselves.
  const solved: readonly number[] = [
    ...new Set([
      work.span.interval.start,
      ...work.knots.map(({ second }) => second),
      work.span.interval.end,
    ]),
  ];
  const mendable: readonly {
    readonly violation: IViolation;
    readonly gap: IAutoMovieMotionInterval;
  }[] = violations.flatMap((violation) => {
    const gap: IAutoMovieMotionInterval | null =
      gapAround(solved, violation.worst) ?? gapBeside(solved, violation);
    return gap !== null && isMended(work, violation, gap)
      ? [{ violation, gap }]
      : [];
  });
  let worstMiss: number = 0;
  for (const { violation } of mendable) {
    const miss: number = weightOf(violation);
    if (miss > worstMiss) worstMiss = miss;
  }
  const stalled: boolean =
    work.worstMiss !== undefined &&
    work.halved.length > 0 &&
    worstMiss > 0 &&
    worstMiss >= (1 - PROGRESS) * work.worstMiss;
  const halved: IAutoMovieMotionInterval[] = [];
  const seconds: number[] = [];
  const ended: IAutoMovieStagingReportRound[] = [];
  for (const { violation, gap } of mendable) {
    const { start, end } = gap;
    const divided: number = work.halved.filter(
      (one) => one.start <= start && end <= one.end,
    ).length;
    if (divided >= HALVINGS || stalled) {
      ended.push({
        work: "refinement",
        bodies: Array.from(violation.bodies, (body) => ids[body]!),
        interval: gap,
        rounds: stalled ? Math.max(1, divided) : HALVINGS,
        remains: violation.remains,
      });
      continue;
    }
    if (halved.some((one) => one.start === start)) continue;
    const room: number = ROOM * (end - start);
    halved.push(gap);
    seconds.push(
      Math.min(end - room, Math.max(start + room, violation.worst)),
    );
  }
  return {
    work: seconds.length === 0
      ? work
      : {
          ...work,
          halved: [...work.halved, ...halved],
          between: [...work.between, ...seconds].sort((a, b) => a - b),
          worstMiss,
        },
    ended,
  };
}

/** A corrected span with the seconds that are solved next. */
interface IHalving {
  /** The same object when no further second would help. */
  readonly work: ISpanWork;

  /** Misses that stay, because their time was divided as often as it may be. */
  readonly ended: readonly IAutoMovieStagingReportRound[];
}

/** The time between two seconds in which another one lies, or `null` where it is one of them or lies outside. */
function gapAround(
  seconds: readonly number[],
  second: number,
): IAutoMovieMotionInterval | null {
  const next: number = seconds.findIndex((one) => one > second);
  return next < 1 || seconds[next - 1] === second
    ? null
    : { start: seconds[next - 1]!, end: seconds[next]! };
}

/** The longer time beside a solved second in which a rate is too great, or `null` where nothing of it is. */
function gapBeside(
  seconds: readonly number[],
  violation: IViolation,
): IAutoMovieMotionInterval | null {
  if (!isRateLimit(violation)) return null;
  const { interval, worst } = violation;
  const at: number = seconds.indexOf(worst);
  const beside: readonly IAutoMovieMotionInterval[] = [
    ...(at > 0 && interval.start < worst ? [{ start: seconds[at - 1]!, end: worst }] : []),
    ...(at >= 0 && at + 1 < seconds.length && worst < interval.end ? [{ start: worst, end: seconds[at + 1]! }] : []),
  ].filter(({ start, end }) => start < end);
  return beside.length === 0
    ? null
    : beside.reduce((one, other) => (other.end - other.start > one.end - one.start
        ? other
        : one));
}

/** Whether a solve between two seconds could take a miss away that both of them do not have. */
function isMended(
  { knots, copied }: ISpanWork,
  violation: IViolation,
  { start, end }: IAutoMovieMotionInterval,
): boolean {
  if (needsTime(violation)) return false;
  const isOfMass: boolean = isUnborne(violation);
  // Without a place of the mass no solve can bring the body back over what bears it. A copy has not asked for one yet.
  if (
    isOfMass &&
    !copied &&
    !knots.some(({ parts }) => parts.some((
    { answers },
  ) => answers.some(isEdge)))
  )
    return false;
  const isMissed = (second: number): boolean =>
    knots.some(
      (knot) =>
        knot.second === second &&
        knot.parts.some(({ answers }) =>
          answers.some(
            (answer) => (isOfMass ? isEdge(answer) : answer.statement === violation.statement) && answer.outcome.type !== "met",
          ),
        ),
    );
  return !(isOfMass || violation.statement >= 0) ||
    !(isMissed(start) && isMissed(end));
}
