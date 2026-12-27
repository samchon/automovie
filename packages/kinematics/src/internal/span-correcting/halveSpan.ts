import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingReportRound,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { isEdge } from "../frame-moving/isEdge";
import { straysAcross } from "../least-work/straysAcross";
import { isRateLimit } from "../schedule-setting/isRateLimit";
import { needsTime } from "../schedule-setting/needsTime";
import type { ISpanWork } from "./ISpanWork";
import { countPieces } from "./countPieces";
import { isUnborne } from "./isUnborne";

type IBend = IAutoMovieResolvedSpan.IBend;
type IViolation = AutoMovieKinematicsBaseChecking.IViolation;

/** How often the time between two of the first seconds of a span is divided. */
const HALVINGS: number = 3;

/** Least distance of a new second from both sides, as a share of the time between them. */
const ROOM: number = 1 / 4;

/**
 * Divide the times between solved seconds in which something is still missed.
 *
 * The new solve of a narrow miss stands where most is missed, or as near to it as the room to both sides
 * allows. So its first solve meets it. The error of a cubic falls with the
 * fourth power of its time, so three divisions leave little of what it strays. It is flat around its most, so the
 * second at which that is read tells little, and the longer of two unequal parts keeps most of it. A miss that
 * spreads like it is divided in the middle. Three divisions give at
 * most nine solved moments between two first seconds, both of these included. What is missed
 * after them is told.
 *
 * That holds for a time in which nothing that is read bends. Where something bends more than one cubic can
 * follow, the time is divided at the bend, and this counts as none of the three. How near it lies to
 * a solved second does not matter, only how far the cubic strays from there. It ends, because each
 * bend is taken once.
 *
 * A corner of what a statement ties is gone around between the two seconds that are given for it. It moves
 * with the movement that is read there, so it counts as one of the three.
 *
 * Beside a second at which a chain stands at its full length the chain bends like a root, and a cubic errs there
 * by a fixed share of the way of its ends, however short its time is. So the time is divided as near to that second
 * as the room allows. The piece beside it falls to a quarter each time, and the one behind it follows a smooth way.
 *
 * Else each time gets one second at a check, whatever is missed in it. Another miss there is seen by the
 * next check, if that second has not taken it away. Only a miss that spreads over all of a time like the
 * error of a cubic tells more at once. It takes every bend that the time would be divided at. Where none
 * is, it tells into how many equal pieces the time has to be divided. They count as the divisions that
 * would give as many.
 *
 * Solving the same pose again adds nothing. A rate at that second depends on the cubic beside
 * it, as does the acceleration that the supports must bear. Divide that time when no miss
 * inside it already names a second.
 *
 * @param ids The bodies of the staging by their numbers.
 * @param tolerance What a place and a turn may miss. Absent, every time is divided in two where most is missed.
 * @param cornersOf Seconds within a time that go around the corners of what a missed statement ties. Absent, it has none.
 */
export function halveSpan(
  work: ISpanWork,
  violations: readonly IViolation[],
  ids: readonly string[],
  tolerance?: Pick<IAutoMovieTolerance, "distance" | "angle">,
  cornersOf?: (
    statement: number,
    within: IAutoMovieMotionInterval,
    worst: number,
  ) => readonly number[],
  splits?: ReadonlyMap<IViolation, IAutoMovieMotionInterval>,
): IHalving {
  // Mostly the first and the last solve stand at the ends themselves.
  const solved: readonly number[] = [
    ...new Set([
      work.span.interval.start,
      ...work.knots.map(({ second }) => second),
      work.span.interval.end,
    ]),
  ];
  const chosen: Map<
    number,
    {
      readonly gap: IAutoMovieMotionInterval;
      readonly seconds: readonly number[];
      readonly beside: boolean;
      /** The boundary pair that selected this midpoint on this movement. */
      readonly midpoint?: IAutoMovieMotionInterval;
      /** How many of the divisions it uses up. A bend uses none. */
      readonly halvings: number;
    }
  > = new Map();
  const ended: IAutoMovieStagingReportRound[] = [];
  const requested = new Set(work.between);
  const rateGaps = new Map<number, IAutoMovieMotionInterval>();
  const rateLimits: { start: number; body: string; part: string }[] = [];
  let jointLimited: boolean = work.jointLimited === true;
  for (const violation of violations) {
    const around: IAutoMovieMotionInterval | null = gapAround(
      solved,
      violation.worst,
    );
    const gap: IAutoMovieMotionInterval | null = around ??
      gapBeside(solved, violation);
    if (gap === null) continue;
    const { start, end } = gap;
    const keys: IAutoMovieMotionInterval | undefined = splits?.get(violation);
    const middle: boolean = keys?.start === start && keys.end === end;
    const existing = chosen.get(start);
    // Opposite peaks at the ends of one profile can request the same
    // switch. Only a scheduled switch with no intervening bend answers
    // both. An exhausted budget still reports each signed miss.
    if (middle && around === null && existing?.midpoint === keys) continue;
    if (!isMended(work, violation, gap)) continue;
    // Subdivision cannot increase the total distance available at the speed limit.
    // The finding stands. Other joints and other limits in the same gap still get a solve.
    const { of } = violation;
    if (of.type === "limit" && of.field === "speed" && !work.copied &&
      work.unreachable?.some((one) => one.start === start && one.end === end &&
        !one.ambiguous && ids[one.body] === of.body && one.part === of.part)) continue;
    const divided: number = work.halved.filter(
      (one) => one.start <= start && end <= one.end,
    ).length;
    // A jump can keep its height while the interval containing it shrinks.
    const room: number = ROOM * (end - start);
    const bends: readonly IBend[] = work.span.bends ?? [];
    const bend: number | null = nearestBend(bends, gap, violation.worst);
    const beside: boolean = around === null;
    const stretched: "start" | "end" | null = bend === null && !beside
      ? stretchedSide(work, violation, gap)
      : null;
    const asked: number = beside || stretched !== null || tolerance === undefined
      ? 1
      : countPieces(violation, gap, tolerance);
    const preferred: number = stretched === "start"
      ? start + room
      : stretched === "end"
        ? end - room
        : Math.min(end - room, Math.max(start + room, violation.worst));
    // A quarter can round back to the endpoint even when the middle is still representable.
    const second: number = bend ??
      (asked > 1 ? (start + end) / 2 : middle || preferred <= start || preferred >= end ? start + (end - start) / 2 : preferred);
    if (
      (bend === null &&
      divided >= HALVINGS) ||
      second <= start ||
      second >= end
    ) {
      ended.push({
        work: "refinement",
        bodies: Array.from(violation.bodies, (body) => ids[body]!),
        interval: gap,
        rounds: divided,
        remains: violation.remains,
      });
      continue;
    }
    // A later split can still need a joint correction after the limit itself is met.
    if (
      violation.of.type === "limit" &&
      !isUnborne(violation) &&
      violation.of.field !== "clearance" &&
      !isRateLimit(violation)
    ) jointLimited = true;
    const pieces: number = Math.min(
      Math.max(asked, 2),
      1 << (HALVINGS - divided),
    );
    const corners: readonly number[] = bend === null && stretched === null && !beside && violation.statement >= 0
      ? (cornersOf?.(violation.statement, gap, violation.worst) ?? [])
      : [];
    const candidates: readonly number[] = bend !== null && asked > 2
      ? bendsWithin(bends, gap, violation.worst)
      : corners.length > 0
        ? corners
        : bend !== null || pieces === 2
          ? [second]
          : Array.from({ length: pieces - 1 }, (_, index) => start + ((index + 1) * (end - start)) / pieces)
              .filter((at, i, list) => start < at && at < end && at !== list[i - 1]);
    // A requested second can disappear when a lock takes over. Asking
    // for it again cannot change that solve, even for an uncharged bend.
    const seconds = candidates.filter((at) =>
      start < at && at < end && !requested.has(at),
    );
    if (seconds.length === 0) {
      ended.push({
        work: "refinement", bodies: Array.from(violation.bodies, (body) => ids[body]!),
        interval: gap, rounds: divided, remains: violation.remains,
      });
      continue;
    }
    if (!keys && of.type === "limit" && of.field === "acceleration" &&
      work.span.statements.length && (requested.has(start) || requested.has(end))) {
      rateGaps.set(start, gap);
      rateLimits.push({ start, body: of.body, part: of.part });
    }
    // Of misses that ask for as many seconds the first one counts.
    if (
      existing !== undefined && (!existing.beside || beside) &&
      seconds.length <= existing.seconds.length
    ) continue;
    chosen.set(start, {
      gap,
      seconds,
      beside,
      ...(middle && beside && bends.length === 0 ? { midpoint: keys } : {}),
      halvings: bend !== null
        ? 0
        : corners.length > 0
          ? 1
          : pieces > 4
            ? 3
            : pieces > 2
              ? 2
              : 1,
    });
  }
  const halved: readonly IAutoMovieMotionInterval[] = [...chosen.values()].flatMap(
    ({ gap, halvings }) => Array.from({ length: halvings }, () => gap),
  );
  const seconds: readonly number[] = [...chosen.values()].flatMap(
    (one) => one.seconds,
  );
  const pair = violations.length > 0 ? splits?.get(violations[0]!) : undefined;
  const acceleration = pair && violations.every((one) => splits!.get(one) === pair)
    ? { start: pair.start, end: pair.end }
    : undefined;
  return {
    work: seconds.length === 0
      ? work
      : {
          ...work,
          jointLimited,
          acceleration,
          rateGaps: rateGaps.size ? [...rateGaps.values()] : undefined,
          rateLimits: rateLimits.length ? rateLimits : undefined,
          halved: [...work.halved, ...halved],
          between: [...work.between, ...seconds].sort((a, b) => a - b),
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

/**
 * The end of a time at which the rates let go the very place that is missed, or `null` where both ends or neither did.
 *
 * Only a way that is missed counts. A speed or an acceleration gains nothing from a shorter piece.
 */
function stretchedSide(
  { knots }: ISpanWork,
  { of, statement, remains: { unit } }: IViolation,
  { start, end }: IAutoMovieMotionInterval,
): "start" | "end" | null {
  if (of.type !== "statement" || (unit !== "m" && unit !== "deg")) return null;
  const lets = (second: number): boolean =>
    knots.some((knot) => knot.second === second && knot.yields?.includes(statement) === true);
  const [first, last] = [lets(start), lets(end)];
  return first === last ? null : first ? "start" : "end";
}

/** The bend nearest to a second that one cubic over a time cannot follow, or `null` when there is none. */
function nearestBend(
  bends: readonly IBend[],
  { start, end }: IAutoMovieMotionInterval,
  second: number,
): number | null {
  const length: number = end - start;
  let nearest: number | null = null;
  for (const bend of bends)
    if (
      bend.second > start && bend.second < end && straysAcross(bend, length, (bend.second - start) / length) &&
      (nearest === null ||
        Math.abs(bend.second - second) < Math.abs(nearest - second))
    )
      nearest = bend.second;
  return nearest;
}

/** The bends at which a time is divided until one cubic can follow each part, rising. The first one is the nearest to a second. */
function bendsWithin(
  bends: readonly IBend[],
  { start, end }: IAutoMovieMotionInterval,
  second: number,
): readonly number[] {
  const bend: number | null = nearestBend(bends, { start, end }, second);
  if (bend === null) return [];
  return [
    ...bendsWithin(bends.filter((one) => one.second < bend), { start, end: bend }, (start + bend) / 2),
    bend,
    ...bendsWithin(bends.filter((one) => one.second > bend), { start: bend, end }, (bend + end) / 2),
  ];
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

/** The longer time beside a solved second affected by a rate or support miss, if any. */
function gapBeside(
  seconds: readonly number[],
  violation: IViolation,
): IAutoMovieMotionInterval | null {
  if (!isRateLimit(violation) && !isUnborne(violation)) return null;
  const { interval, worst } = violation;
  const at: number = seconds.indexOf(worst);
  const beside: readonly IAutoMovieMotionInterval[] = [
    ...(at > 0 && interval.start < worst ? [{ start: seconds[at - 1]!, end: worst }] : []),
    ...(at >= 0 && at + 1 < seconds.length && worst < interval.end ? [{ start: worst, end: seconds[at + 1]! }] : []),
  ].filter(({ start, end }) => start < end);
  return beside.length === 0
    ? null
    : beside.reduce(
        (one, other) => (other.end - other.start > one.end - one.start
          ? other
          : one),
      );
}

/** Whether a solve between two seconds could take a miss away that both of them do not have. */
function isMended(
  { knots, copied }: ISpanWork,
  violation: IViolation,
  { start, end }: IAutoMovieMotionInterval,
): boolean {
  if (needsTime(violation)) return false;
  const isOfMass: boolean = isUnborne(violation);
  const concerns = (knot: ISpanWork["knots"][number], part: number): boolean => {
    const asked = knot.asked[part];
    // Older answers without a part index do not identify a different body.
    return !asked || asked.unknowns.some(({ body }) => violation.bodies.includes(body));
  };
  // Without a place of the mass no solve can bring the body back over what bears it. A copy has not asked for one yet.
  if (
    isOfMass &&
    !copied &&
    !knots.some((knot) => (violation.worst !== start && violation.worst !== end ||
      start <= knot.second && knot.second <= end) && (
      knot.supported?.some(({ bodies, edges }) =>
        edges.length > 0 && bodies.some((body) => violation.bodies.includes(body))) ||
      knot.parts.some(({ answers }, part) => concerns(knot, part) && answers.some(isEdge))))
  )
    return false;
  const isMissed = (second: number): boolean =>
    knots.some(
      (knot) =>
        knot.second === second &&
        knot.parts.some(({ answers }, part) =>
          answers.some(
            (answer) => {
              if (isOfMass)
                return concerns(knot, part) && isEdge(answer) && answer.outcome.type !== "met";
              if (answer.statement !== violation.statement ||
                (answer.outcome.type !== "nearest" && answer.outcome.type !== "impossible")) return false;
              // A smaller or differently measured residual at a knot cannot
              // account for a larger miss inside the interval.
              const { remains } = answer.outcome;
              return remains.unit === violation.remains.unit &&
                Math.abs(remains.value) >= Math.abs(violation.remains.value);
            },
          ),
        ),
    );
  return !(isOfMass || violation.statement >= 0) ||
    !(isMissed(start) && isMissed(end));
}
