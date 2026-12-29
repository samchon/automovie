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
  if (
    last.staging.bodies.length !== staging.bodies.length ||
    !sameContent(last.staging.staging.tolerance, tolerance) ||
    !sameContent(last.staging.staging.gravity, gravity)
  )
    return { until: () => -Infinity, cuts, says: () => false, times: () => false, body: () => false };

  // When statement or moment counts changed (e.g. an unrelated statement was inserted or
  // removed), match statements by stable declaration path + pass + type and compare resolved
  // seconds so unaffected bodies and statements retain their cached answers.
  if (old!.length !== next!.length || before!.length !== now!.length) {
    return compareShiftedLooks({ staging, schedule, pieces }, last, cuts);
  }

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

/** Stable key identifying a resolved statement across list-size changes. */
function statementKey({ address, statement }: IAutoMovieResolvedStatement): string {
  return `${address.path.join("\0")}\x01${address.passes.join(",")}\x01${statement.type}`;
}

/** Strip raw moment/statement index arrays and derived ordinal rank before comparing matched statement payloads. */
function statementPayload(stmt: IAutoMovieResolvedStatement) {
  const {
    location: _location,
    from: _from,
    to: _to,
    cuts: _cuts,
    moments: _moments,
    statements: _statements,
    rank: _rank,
    ...rest
  } = stmt;
  return rest;
}

/**
 * Match two looks whose statement or moment counts differ using stable declaration paths.
 *
 * Only bodies touched by added, removed, or changed non-`onlyMoves` statements (or whose
 * phase relation sets changed) have their cutoff lowered; unaffected bodies keep `Infinity`.
 */
function compareShiftedLooks(
  { staging, schedule }: IStaged,
  last: IStaged,
  cuts: readonly number[],
): ILookLikeness {
  const old = last.staging.statements;
  const next = staging.statements;
  const before = last.schedule.seconds;
  const now = schedule.seconds;

  // Build unique stable-key map on old statements (ambiguous duplicate keys map to -2).
  const oldByKey = new Map<string, number>();
  for (let i: number = 0; i < old.length; ++i) {
    const key = statementKey(old[i]!);
    oldByKey.set(key, oldByKey.has(key) ? -2 : i);
  }
  const nextCounts = new Map<string, number>();
  for (let i: number = 0; i < next.length; ++i) {
    const key = statementKey(next[i]!);
    nextCounts.set(key, (nextCounts.get(key) ?? 0) + 1);
  }

  const oldOfNew = new Int32Array(next.length).fill(-1);
  const newOfOld = new Int32Array(old.length).fill(-1);
  for (let i: number = 0; i < next.length; ++i) {
    const key = statementKey(next[i]!);
    if (nextCounts.get(key) !== 1) continue;
    const oldIdx = oldByKey.get(key);
    if (oldIdx !== undefined && oldIdx >= 0) {
      oldOfNew[i] = oldIdx;
      newOfOld[oldIdx] = i;
    }
  }

  const sameMomentTime = (oldM: number, newM: number): boolean => {
    if (oldM < 0 && newM < 0) return true;
    if (oldM < 0 || newM < 0) return false;
    return Object.is(before[oldM], now[newM]);
  };

  const timesMatch = (i: number): boolean => {
    const oldIdx = oldOfNew[i]!;
    if (oldIdx < 0) return false;
    const was = old[oldIdx]!;
    const is = next[i]!;
    if (!sameMomentTime(was.from, is.from) || !sameMomentTime(was.to, is.to))
      return false;
    if (
      was.moments.length !== is.moments.length ||
      was.cuts.length !== is.cuts.length
    )
      return false;
    for (let k: number = 0; k < is.moments.length; ++k)
      if (!sameMomentTime(was.moments[k]!, is.moments[k]!)) return false;
    for (let k: number = 0; k < is.cuts.length; ++k)
      if (!sameMomentTime(was.cuts[k]!, is.cuts[k]!)) return false;
    return true;
  };

  const payloadSame: boolean[] = new Array<boolean>(next.length).fill(false);
  for (let i: number = 0; i < next.length; ++i) {
    const oldIdx = oldOfNew[i]!;
    if (oldIdx < 0) continue;
    const was = old[oldIdx]!;
    const is = next[i]!;
    if (was.statements.length !== is.statements.length) continue;
    let subOk = true;
    for (let k: number = 0; k < is.statements.length; ++k) {
      if (oldOfNew[is.statements[k]!] !== was.statements[k]) {
        subOk = false;
        break;
      }
    }
    if (!subOk) continue;
    payloadSame[i] =
      was === is || sameContent(statementPayload(was), statementPayload(is));
  }

  const bodyEarliest = new Map<number, number>();
  const lowerBody = (body: number, second: number): void => {
    const prev = bodyEarliest.get(body);
    if (prev === undefined || second < prev) bodyEarliest.set(body, second);
  };
  const earliestOf = (
    stmt: IAutoMovieResolvedStatement,
    sec: Float64Array,
  ): number => (stmt.from < 0 ? -Infinity : sec[stmt.from]!);

  // Added or changed statements in `next`
  for (let i: number = 0; i < next.length; ++i) {
    const is = next[i]!;
    const oldIdx = oldOfNew[i]!;
    if (oldIdx < 0) {
      if (onlyMoves(is)) continue;
      const from = earliestOf(is, now);
      for (const body of bodiesOfStatement(next, is)) lowerBody(body, from);
      continue;
    }
    const was = old[oldIdx]!;
    if (payloadSame[i] && timesMatch(i)) continue;
    if (onlyMoves(was) && onlyMoves(is)) continue;
    const from = Math.min(earliestOf(was, before), earliestOf(is, now));
    for (const body of bodiesOfStatement(old, was)) lowerBody(body, from);
    for (const body of bodiesOfStatement(next, is)) lowerBody(body, from);
  }
  // Removed statements in `old`
  for (let i: number = 0; i < old.length; ++i) {
    if (newOfOld[i]! >= 0) continue;
    const was = old[i]!;
    if (onlyMoves(was)) continue;
    const from = earliestOf(was, before);
    for (const body of bodiesOfStatement(old, was)) lowerBody(body, from);
  }

  // Match phases by exact interval and mapped relation indices
  const oldPhaseKey = (phase: IAutoMovieResolvedPhase): string =>
    `${phase.interval.start}:${phase.interval.end}:${phase.relations.join(",")}`;
  const oldPhaseMap = new Map<string, number>();
  for (let p: number = 0; p < last.schedule.phases.length; ++p) {
    oldPhaseMap.set(oldPhaseKey(last.schedule.phases[p]!), p);
  }
  const oldPhaseOfNew = new Int32Array(schedule.phases.length).fill(-1);
  const matchedOldPhase = new Uint8Array(last.schedule.phases.length);
  for (let p: number = 0; p < schedule.phases.length; ++p) {
    const phase = schedule.phases[p]!;
    const mapped: number[] = [];
    let allMapped = true;
    for (let r: number = 0; r < phase.relations.length; ++r) {
      const oldRel = oldOfNew[phase.relations[r]!]!;
      if (oldRel < 0) {
        allMapped = false;
        break;
      }
      mapped.push(oldRel);
    }
    if (allMapped) {
      // Contact order determines the order of loads and findings.
      const found = oldPhaseMap.get(
        `${phase.interval.start}:${phase.interval.end}:${mapped.join(",")}`,
      );
      if (found !== undefined &&
        Object.is(phase.interval.start, last.schedule.phases[found]!.interval.start) &&
        Object.is(phase.interval.end, last.schedule.phases[found]!.interval.end)) {
        oldPhaseOfNew[p] = found;
        matchedOldPhase[found] = 1;
        continue;
      }
    }
    // Unmatched phase: lower cutoff only for bodies participating in its relations.
    for (let r: number = 0; r < phase.relations.length; ++r) {
      for (const body of bodiesOfStatement(next, next[phase.relations[r]!]!))
        lowerBody(body, phase.interval.start);
    }
  }
  for (let p: number = 0; p < last.schedule.phases.length; ++p) {
    if (matchedOldPhase[p]) continue;
    const phase = last.schedule.phases[p]!;
    for (let r: number = 0; r < phase.relations.length; ++r) {
      for (const body of bodiesOfStatement(old, old[phase.relations[r]!]!))
        lowerBody(body, phase.interval.start);
    }
  }

  const bodies: Map<number, boolean> = new Map();
  return {
    until: (asked) => {
      let least: number = Infinity;
      for (let i: number = 0; i < asked.length; ++i) {
        const at: number | undefined = bodyEarliest.get(asked[i]!);
        if (at !== undefined && at < least) least = at;
      }
      return least;
    },
    cuts,
    says: (number) =>
      payloadSame[number]! &&
      next[number]!.statements.every((other: number): boolean => payloadSame[other]!),
    times: timesMatch,
    body: (number) => {
      let found: boolean | undefined = bodies.get(number);
      if (found === undefined) {
        found = sameContent(
          declared(last.staging.bodies[number]!),
          declared(staging.bodies[number]!),
        );
        bodies.set(number, found);
      }
      return found;
    },
    oldStatement: (number) => oldOfNew[number] ?? -1,
    currentStatement: (number) => newOfOld[number] ?? -1,
    oldPhase: (phase) => oldPhaseOfNew[phase] ?? -1,
  };
}
