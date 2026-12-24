import type { IAutoMovieStagingReportRound } from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";

import type { IHalved } from "./IHalved";
import type { ISpanWork } from "./ISpanWork";
import { isEdge } from "./isEdge";
import { isRateLimit } from "./isRateLimit";
import { isUnborne } from "./isUnborne";
import { needsTime } from "./needsTime";

type IViolation = AutoMovieKinematicsBaseChecking.IViolation;

/** How often the time between two of the first seconds of a span is halved. */
const HALVINGS: number = 10;

/** Solves at the place of the greatest miss after which it has to be smaller. */
const TRIES: number = 2;

/**
 * Share of a miss that may be left after so many tries. A part is at most three quarters of
 * its time, so even a miss that falls with the root of the time comes to this.
 */
const LEFT: number = 3 / 4;

/** Least distance of a new second from both sides, as a share of the time between them. */
const ROOM: number = 1 / 4;

/** Distance within which one second serves another place too, as a share of the same time. */
const BESIDE: number = 1 / 8;

/**
 * Divide the times between solved seconds in which something is still missed.
 *
 * The new solve stands where most is missed, or as near to it as the room to both sides
 * allows. So a narrow miss is met by its first solve. Where a cubic strays from what is asked,
 * the shorter times take most of the miss away. Where two poses do not belong to one way, as
 * with a limb that bends to the other side, the miss moves into one of the parts in its whole
 * size however short that is. So two solves at the greatest miss that leave more than three
 * quarters of it end the division there, and what is left is told. A miss without a finite size
 * shows no progress and ends in the same way.
 *
 * Besides, a division that leaves more than half of the miss is counted over the whole time
 * between two first seconds, and after ten of them the miss stays.
 *
 * A miss at a solved second adds nothing, because the same solve would answer the same. Only a speed or
 * an acceleration that is too great there belongs to the cubic beside it, so that time is divided.
 * With each division the means that no way can change draw near to what the cubic does, so after
 * a few of them the limit is kept or is known to need more time.
 *
 * @param ids The bodies of the staging by their numbers.
 */
export function halveSpan(
  work: ISpanWork,
  violations: readonly IViolation[],
  ids: readonly string[],
): IHalving {
  const { span } = work;
  const firsts: readonly number[] = [
    span.interval.start,
    ...span.seconds,
    span.interval.end,
  ];
  const solved: readonly number[] = [
    span.interval.start,
    ...work.knots.map(({ second }) => second),
    span.interval.end,
  ];
  const halved: IHalved[] = [...work.halved];
  const seconds: Set<number> = new Set();
  const ended: IAutoMovieStagingReportRound[] = [];
  for (const violation of violations) {
    const gap: readonly [number, number] | null = gapAround(solved, violation.worst) ??
      gapBeside(solved, violation);
    if (gap === null || !isMended(work, violation, gap)) continue;
    const [start, end]: readonly [number, number] = gap;
    const outer: readonly [number, number] | null = gapAround(
      firsts,
      (start + end) / 2,
    );
    if (outer === null) continue;
    const length: number = end - start;
    const best: number = Math.min(
      end - ROOM * length,
      Math.max(start + ROOM * length, violation.worst),
    );
    // One second for several misses that lie together keeps the pieces of the movement few.
    const second: number = [...seconds].find((other) => start < other && other < end && Math.abs(other - best) <= BESIDE * length) ??
      best;
    const one: IHalved = {
      start,
      end,
      key: keyOf(violation),
      missed: Math.abs(violation.remains.value),
      solves: Math.abs(second - violation.worst) <= BESIDE * length,
    };
    const own: readonly IHalved[] = halved.filter(
      ({ key, start, end }) => key === one.key && outer[0] <= start && end <= outer[1],
    );
    const stands: boolean = isStanding(one, own);
    if (
      stands ||
      depthOf(length, outer[1] - outer[0]) >= HALVINGS ||
      (isVain(one, own) &&
        own.filter((other) => isVain(other, own)).length >= HALVINGS)
    ) {
      ended.push({
        work: "refinement",
        bodies: Array.from(violation.bodies, (body) => ids[body]!),
        interval: { start, end },
        rounds: stands ? TRIES : HALVINGS,
        remains: violation.remains,
      });
      continue;
    }
    if (!own.some((other) => other.start === start && other.end === end))
      halved.push(one);
    seconds.add(second);
  }
  return {
    work: seconds.size === 0
      ? work
      : {
          ...work,
          halved,
          between: [...work.between, ...seconds].sort((a, b) => a - b),
        },
    ended,
  };
}

/** A corrected span with the seconds that are solved next. */
interface IHalving {
  /** The same object when no further second would help. */
  readonly work: ISpanWork;

  /** Misses that stay, because further solves would not take them away. */
  readonly ended: readonly IAutoMovieStagingReportRound[];
}

/** The two seconds around another one, or `null` where it is one of them or lies outside. */
function gapAround(
  seconds: readonly number[],
  second: number,
): readonly [number, number] | null {
  const next: number = seconds.findIndex((one) => one > second);
  return next < 1 || seconds[next - 1] === second
    ? null
    : [seconds[next - 1]!, seconds[next]!];
}

/** The longer time beside a solved second in which a rate is too great, or `null` where nothing of it is. */
function gapBeside(
  seconds: readonly number[],
  violation: IViolation,
): readonly [number, number] | null {
  if (!isRateLimit(violation)) return null;
  const { interval, worst } = violation;
  const at: number = seconds.indexOf(worst);
  const beside: readonly (readonly [number, number])[] = [
    ...(at > 0 && interval.start < worst ? [[seconds[at - 1]!, worst] as const] : []),
    ...(at >= 0 && at + 1 < seconds.length && worst < interval.end ? [[worst, seconds[at + 1]!] as const] : []),
  ].filter(([start, end]) => start < end);
  return beside.length === 0
    ? null
    : beside.reduce((one, other) => (other[1] - other[0] > one[1] - one[0]
        ? other
        : one));
}

/** How many halvings bring a time down to about the length of a part of it. */
function depthOf(part: number, whole: number): number {
  let depth: number = 0;
  for (let length: number = part; length * 1.5 < whole; length *= 2) ++depth;
  return depth;
}

/** Whether the division that made this time has left more than half of the miss. */
function isVain(one: IHalved, all: readonly IHalved[]): boolean {
  const before: IHalved | undefined = aroundOf(one, all)[0];
  return before !== undefined &&
    (one.missed === Infinity ||
    one.missed > before.missed / 2);
}

/** Whether the last solves stood where most was missed and have left nearly all of it. */
function isStanding(one: IHalved, all: readonly IHalved[]): boolean {
  const before: IHalved | undefined = aroundOf(one, all).filter(
    ({ solves }) => solves,
  )[TRIES -
    1];
  return before !== undefined && !(one.missed < LEFT * before.missed);
}

/** The times that were divided on the way to this one, the shortest first. */
function aroundOf(one: IHalved, all: readonly IHalved[]): readonly IHalved[] {
  return all
    .filter(({ start, end }) => start <= one.start && one.end <= end && one.end - one.start < end - start)
    .sort((a, b) => a.end - a.start - (b.end - b.start));
}

/** Whether a solve between two seconds could take a miss away that both of them do not have. */
function isMended(
  { knots, copied }: ISpanWork,
  violation: IViolation,
  gap: readonly [number, number],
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
  return !(isOfMass || violation.statement >= 0) || !gap.every(isMissed);
}

/** What two misses have in common when a later check has found the same one again. */
function keyOf({ of, statement, bodies, remains }: IViolation): string {
  return JSON.stringify([
    statement,
    Array.from(bodies),
    remains.unit,
    ...(of.type === "limit" ? [of.body, of.part, of.field] : []),
  ]);
}
