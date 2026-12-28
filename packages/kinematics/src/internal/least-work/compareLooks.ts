import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsSurfacePreparing } from "../../services/AutoMovieKinematicsSurfacePreparing";
import { sameContent } from "../frame-reading/sameContent";
import { bodiesOfStatement } from "../staging-opening/bodiesOfStatement";
import type { ILookLikeness } from "./ILookLikeness";
import { looseCuts } from "./looseCuts";

/**
 * Tell what of the staging and its times is the same for two looks at it.
 *
 * Statements and bodies are compared by what they say, so a play at other seconds finds again what comes
 * before the first second that changed. From the first moment or phase on that differs nothing counts as
 * the same, and for the bodies of a statement that says something else from its begin on. A goal and keys
 * are read by no test but their own, so what else they change stands in the curves alone.
 */
export function compareLooks(
  { staging, schedule, pieces }: IStaged,
  last: IStaged,
): ILookLikeness {
  const cuts: readonly number[] = looseCuts(last.pieces, pieces);
  if (last.staging === staging && last.schedule === schedule)
    return { until: () => Infinity, cuts, says: () => true, times: () => true, body: () => true };

  const [old, next]: readonly (readonly IAutoMovieResolvedStatement[])[] = [
    last.staging.statements,
    staging.statements,
  ];
  const [before, now]: readonly Float64Array[] = [
    last.schedule.seconds,
    schedule.seconds,
  ];
  const { tolerance, gravity } = staging.staging;
  // Statements and moments are named by their numbers, so without as many of them no number means the same.
  if (last.staging.bodies.length !== staging.bodies.length ||
      old!.length !== next!.length || before!.length !== now!.length ||
      !sameContent(last.staging.staging.tolerance, tolerance) || !sameContent(last.staging.staging.gravity, gravity))
    return { until: () => -Infinity, cuts, says: () => false, times: () => false, body: () => false };

  const same: readonly boolean[] = next!.map((
    is: IAutoMovieResolvedStatement,
    number: number,
  ): boolean =>
    is === old![number] || sameContent({ ...old![number]!, location: null }, { ...is, location: null }));
  const common: number = firstChange(last.schedule, schedule);
  const bodyEarliest: Map<number, number> = new Map();
  for (let number: number = 0; number < next!.length; ++number) {
    const is: IAutoMovieResolvedStatement = next![number]!;
    const was: IAutoMovieResolvedStatement = old![number]!;
    if (same[number] || (onlyMoves(was) && onlyMoves(is))) continue;
    let from: number = Infinity;
    for (const moment of [was.from, is.from]) {
      if (moment < 0) {
        from = -Infinity;
        break;
      }
      const a: number = before![moment]!;
      const b: number = now![moment]!;
      if (a < from) from = a;
      if (b < from) from = b;
    }
    if (from >= common) continue;
    for (const body of bodiesOfStatement(old!, was)) {
      const prev: number | undefined = bodyEarliest.get(body);
      if (prev === undefined || from < prev) bodyEarliest.set(body, from);
    }
    for (const body of bodiesOfStatement(next!, is)) {
      const prev: number | undefined = bodyEarliest.get(body);
      if (prev === undefined || from < prev) bodyEarliest.set(body, from);
    }
  }
  const bodies: Map<number, boolean> = new Map();
  return {
    until: (asked) => {
      let least: number = common;
      for (let i: number = 0; i < asked.length; ++i) {
        const at: number | undefined = bodyEarliest.get(asked[i]!);
        if (at !== undefined && at < least) least = at;
      }
      return least;
    },
    cuts,
    says: (number) => same[number]! && next![number]!.statements.every((
      other: number,
    ): boolean => same[other]!),
    times: (number) => {
      const { from, to, moments, cuts: ends }: IAutoMovieResolvedStatement = next![number]!;
      return [from, to, ...moments, ...ends].every((moment: number): boolean => Object.is(before![moment], now![moment]));
    },
    body: (number) => {
      let found: boolean | undefined = bodies.get(number);
      if (found === undefined) {
        found = sameContent(declared(last.staging.bodies[number]!), declared(staging.bodies[number]!));
        bodies.set(number, found);
      }
      return found;
    },
  };
}

type IStaged = Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "pieces">;

/** Whether a statement does nothing but move bodies, so that no test of another one asks for it. */
function onlyMoves(
  { statement: { type } }: IAutoMovieResolvedStatement,
): boolean {
  return type === "goal" || type === "keys";
}

/** A body without the solids that a caller holds ready beside its rig, which say nothing that the rig does not. */
function declared(
  body: IAutoMovieResolvedBody & AutoMovieKinematicsSurfacePreparing.ISurfaces,
): IAutoMovieResolvedBody {
  const { lines: _lines, gaps: _gaps, ...said } = body;
  return said;
}

/** The first second at which a moment or a phase is another one. */
function firstChange(
  was: IAutoMovieResolvedSchedule,
  is: IAutoMovieResolvedSchedule,
): number {
  let until: number = Infinity;
  for (const [moment, second] of is.seconds.entries()) {
    const before: number = was.seconds[moment]!;
    if (!Object.is(before, second)) until = Math.min(until, before, second);
  }
  for (
    let index: number = 0;
    index < Math.max(was.phases.length, is.phases.length);
    ++index
  ) {
    const [a, b]: readonly (IAutoMovieResolvedPhase | undefined)[] = [
      was.phases[index],
      is.phases[index],
    ];
    if (a !== undefined && b !== undefined && Object.is(a.interval.start, b.interval.start) &&
        Object.is(a.interval.end, b.interval.end) && sameContent(a.relations, b.relations))
      continue;
    return Math.min(
      until,
      a?.interval.start ?? Infinity,
      b?.interval.start ?? Infinity,
    );
  }
  return until;
}
