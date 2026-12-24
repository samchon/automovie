import type { IAutoMovieResolvedViolation, IAutoMovieStagingReportRound } from "@automovie/interface";
import type { AutoMovieKinematicsPoseSolve } from "@automovie/kinematics";

import type { IHalved } from "./IHalved";
import type { ISpanWork } from "./ISpanWork";
import { isUnborne } from "./isUnborne";
import { needsTime } from "./needsTime";

/** How often the time between two of the first seconds of a span is halved. */
const HALVINGS: number = 10;

/** A corrected span with the seconds that are solved next. */
interface IHalving {
  /** The same object when no further second would help. */
  readonly work: ISpanWork;

  /** Misses that stay because their time was halved as often as it may be. */
  readonly ended: readonly IAutoMovieStagingReportRound[];
}

/**
 * Halve the times between solved seconds in which something is still missed.
 *
 * Where a cubic between two solves strays from what is asked, half the time takes most of the
 * miss away. So the halves of halves are few there. Where it does not, both halves miss as
 * before, their halves again, and the number of solves would double each time. So a halving
 * that leaves more than half of the miss is counted over the whole time between two first
 * seconds, and after ten of them the miss stays. A single miss that such halvings only close in
 * on still has all ten of its own.
 *
 * A miss at a solved second adds nothing, because the same solve would answer the same.
 *
 * @param ids The bodies of the staging by their numbers.
 */
export function halveSpan(
  work: ISpanWork,
  violations: readonly IAutoMovieResolvedViolation[],
  ids: readonly string[],
): IHalving {
  const { span } = work;
  const firsts: readonly number[] = [span.interval.start, ...span.seconds, span.interval.end];
  const solved: readonly number[] = [span.interval.start, ...work.knots.map(({ second }) => second), span.interval.end];
  const halved: IHalved[] = [...work.halved];
  const seconds: Set<number> = new Set();
  const ended: IAutoMovieStagingReportRound[] = [];
  for (const violation of violations) {
    const gap: readonly [number, number] | null = gapAround(solved, violation.worst);
    const outer: readonly [number, number] | null = gapAround(firsts, violation.worst);
    if (gap === null || outer === null || !isMended(work, violation, gap)) continue;
    const [start, end]: readonly [number, number] = gap;
    const one: IHalved = { start, end, key: keyOf(violation), missed: Math.abs(violation.remains.value) };
    const own: readonly IHalved[] = halved.filter(
      ({ key, start, end }) => key === one.key && outer[0] <= start && end <= outer[1],
    );
    if (
      depthOf(end - start, outer[1] - outer[0]) >= HALVINGS ||
      (isVain(one, own) && own.filter((other) => isVain(other, own)).length >= HALVINGS)
    ) {
      ended.push({
        work: "refinement",
        bodies: Array.from(violation.bodies, (body) => ids[body]!),
        interval: { start, end },
        rounds: HALVINGS,
        remains: violation.remains,
      });
      continue;
    }
    if (!own.some((other) => other.start === start && other.end === end)) halved.push(one);
    seconds.add((start + end) / 2);
  }
  return {
    work: seconds.size === 0 ? work : { ...work, halved, between: [...work.between, ...seconds].sort((a, b) => a - b) },
    ended,
  };
}

/** The two seconds around another one, or `null` where it is one of them or lies outside. */
function gapAround(seconds: readonly number[], second: number): readonly [number, number] | null {
  const next: number = seconds.findIndex((one) => one > second);
  return next < 1 || seconds[next - 1] === second ? null : [seconds[next - 1]!, seconds[next]!];
}

/** How many halvings lead from a time to a part of it. Halves are not exact in their last bits. */
function depthOf(part: number, whole: number): number {
  let depth: number = 0;
  for (let length: number = part; length * 1.5 < whole; length *= 2) ++depth;
  return depth;
}

/** Whether the halving that made this time has left more than half of the miss. */
function isVain(one: IHalved, all: readonly IHalved[]): boolean {
  const around: readonly IHalved[] = all.filter(
    ({ start, end }) => start <= one.start && one.end <= end && one.end - one.start < end - start,
  );
  if (around.length === 0) return false;
  return one.missed > around.reduce((least, other) => (other.end - other.start < least.end - least.start ? other : least)).missed / 2;
}

/** Whether a solve between two seconds could take a miss away that both of them do not have. */
function isMended({ knots }: ISpanWork, violation: IAutoMovieResolvedViolation, gap: readonly [number, number]): boolean {
  if (needsTime(violation)) return false;
  const isOfMass: boolean = isUnborne(violation);
  // Without a place of the mass no solve can bring the body back over what bears it.
  if (isOfMass && !knots.some(({ parts }) => parts.some(({ answers }) => answers.some(isEdge)))) return false;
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

/** Whether an answer speaks of a border of what bears a mass. */
function isEdge({ statement, part }: AutoMovieKinematicsPoseSolve.IAnswer): boolean {
  return statement === -1 && part === "edge";
}

/** What two misses have in common when a later check has found the same one again. */
function keyOf({ of, statement, bodies, remains }: IAutoMovieResolvedViolation): string {
  return JSON.stringify([
    statement,
    Array.from(bodies),
    remains.unit,
    ...(of.type === "limit" ? [of.body, of.part, of.field] : []),
  ]);
}
