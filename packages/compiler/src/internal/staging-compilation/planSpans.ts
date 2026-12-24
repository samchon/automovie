import type { IAutoMovieResolvedSpan, IAutoMovieResolvedViolation } from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking, AutoMovieKinematicsPoseSolve } from "@automovie/kinematics";

import type { ISpanWork } from "./ISpanWork";
import { isUnborne } from "./isUnborne";
import { needsTime } from "./needsTime";
import { uniteSpans } from "./uniteSpans";

/** What is done next. */
interface IPlan {
  readonly works: readonly ISpanWork[];

  /** Whether a span is new or larger, so that its count goes up. */
  readonly grown: boolean;
}

/**
 * How often a time between two targets is halved. It is then a thousandth of its length,
 * and a miss that is still there is no question of the time between two solves.
 */
const PARTS: number = 1024;

/**
 * Choose the next solves from what a check has found, or `null` when none would help.
 *
 * Where a span is known its correction gets one more second in the middle of the two
 * around the worst place. A miss at a solved second adds nothing, because the same solve
 * would answer the same. A span that is new or has grown is solved again as a whole,
 * united with every one that it touches. One that stays as it is comes back as the same
 * object, so the caller sees which ones need work.
 */
export function planSpans(
  works: readonly ISpanWork[],
  spans: readonly IAutoMovieResolvedSpan[],
  { violations }: AutoMovieKinematicsBaseChecking.IChecked,
): IPlan | null {
  const added: Map<ISpanWork, Set<number>> = new Map();
  const news: IAutoMovieResolvedSpan[] = [];
  for (const span of spans) {
    const known: ISpanWork | undefined = works.find((work) => covers(work.span, span));
    if (known === undefined) {
      news.push({ ...span, violations: new Int32Array(0) });
      continue;
    }
    const seconds: Set<number> = added.get(known) ?? new Set();
    for (const violation of span.violations) {
      const second: number | null = middleOf(known, violations[violation]!);
      if (second !== null) seconds.add(second);
    }
    if (seconds.size > 0) added.set(known, seconds);
  }
  if (news.length === 0) {
    if (added.size === 0) return null;
    return {
      grown: false,
      works: works.map((work) => {
        const seconds: ReadonlySet<number> | undefined = added.get(work);
        return seconds === undefined
          ? work
          : { ...work, between: [...work.between, ...seconds].sort((a, b) => a - b) };
      }),
    };
  }
  return {
    grown: true,
    works: uniteSpans([...news, ...works.map(({ span }) => span)]).map(
      (span): ISpanWork =>
        works.find((work) => work.span === span) ?? { span, between: [], knots: [], corrections: [] },
    ),
  };
}

/** The middle of the solved seconds around the worst place of a violation, or `null`. */
function middleOf({ span, knots }: ISpanWork, violation: IAutoMovieResolvedViolation): number | null {
  if (needsTime(violation)) return null;
  const seconds: readonly number[] = [span.interval.start, ...knots.map(({ second }) => second), span.interval.end];
  const next: number = seconds.findIndex((second) => second > violation.worst);
  if (next < 1 || seconds[next - 1] === violation.worst) return null;
  const [before, behind]: readonly [number, number] = [seconds[next - 1]!, seconds[next]!];
  if (behind - before <= (span.interval.end - span.interval.start) / PARTS) return null;
  const isOfMass: boolean = isUnborne(violation);
  // Without a place of the mass no solve can bring the body back over what bears it.
  if (isOfMass && !knots.some(({ parts }) => parts.some(({ answers }) => answers.some(isEdge)))) return null;
  const missed = (second: number): boolean =>
    knots.some(
      (knot) =>
        knot.second === second &&
        knot.parts.some(({ answers }) =>
          answers.some(
            (answer) =>
              (isOfMass ? isEdge(answer) : answer.statement === violation.statement) && answer.outcome.type !== "met",
          ),
        ),
    );
  return (isOfMass || violation.statement >= 0) && missed(before) && missed(behind) ? null : (before + behind) / 2;
}

/** Whether an answer speaks of a border of what bears a mass. */
function isEdge({ statement, part }: AutoMovieKinematicsPoseSolve.IAnswer): boolean {
  return statement === -1 && part === "edge";
}

function covers(outer: IAutoMovieResolvedSpan, inner: IAutoMovieResolvedSpan): boolean {
  return (
    outer.interval.start <= inner.interval.start &&
    inner.interval.end <= outer.interval.end &&
    inner.statements.every((statement) => outer.statements.includes(statement)) &&
    inner.unknowns.every((unknown) =>
      outer.unknowns.some(
        (other) =>
          other.body === unknown.body &&
          (other.root || !unknown.root) &&
          unknown.coordinates.every((coordinate) => other.coordinates.includes(coordinate)),
      ),
    )
  );
}
