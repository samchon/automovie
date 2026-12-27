import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import { coordinateName } from "../least-work/coordinateName";
import { statementInterval } from "../least-work/statementInterval";
import type { ITimed } from "../leg-solving/ITimed";
import type { IAskedDuration } from "./IAskedDuration";
import type { IClockViolation } from "./IClockViolation";
import { firstPhaseEndingAfter } from "./firstPhaseEndingAfter";
import { missingTime } from "./missingTime";
import { needsTime } from "./needsTime";

/**
 * Ask for the time that a movement needs to keep the limits of its rig.
 *
 * A movement that lasts `s` times as long has its speeds divided by `s` and its
 * accelerations by the square of `s`. So the least factor follows from what every way through the
 * poses exceeds, for each phase (or body-owned scheduled-moment sub-span within a phase) in which
 * a limit is exceeded, and no trial is needed. What the cubic exceeds beyond that is left to
 * further poses. The mass of a body on its contacts does not scale so, which is why the caller
 * may have to ask again.
 *
 * A base that stands still and takes over in stated seconds moves a coordinate by that ramp alone.
 * The ramp lasts as long in a longer phase, so it asks for no time and its limit is told as passed.
 *
 * @param tolerance Seconds within which two times are one. A span that would become longer by no
 *   more than that asks for nothing.
 */
export function stretchPhases(
  { staging, schedule }: Pick<ITimed, "staging" | "schedule">,
  violations: readonly IClockViolation[],
  tolerance: number,
): readonly IAskedDuration[] {
  if (violations.length === 0) return [];
  // Both peaks of one correction may be owned by different steps. Select
  // the step first, then ask once for their common duration. A fixed-rate
  // request has its own moments and needs no phase scaling.
  let direct: Set<IAskedDuration> | undefined;
  let firstScaled: number = 0;
  for (; firstScaled < violations.length; ++firstScaled) {
    const { duration } = violations[firstScaled]!;
    if (duration === undefined) break;
    (direct ??= new Set()).add(duration);
  }
  if (firstScaled === violations.length) return [...direct!];
  const { seconds, phases } = schedule;
  let lastPhaseEnd: number = -Infinity;
  const activePhases: IAutoMovieResolvedPhase[] = [];
  let orderedDisjoint: boolean = true;
  let prevEnd: number = -Infinity;
  for (let i: number = 0; i < phases.length; ++i) {
    const phase: IAutoMovieResolvedPhase = phases[i]!;
    const { start, end } = phase.interval;
    if (end > lastPhaseEnd) lastPhaseEnd = end;
    if (!(end > start)) continue;
    if (start < prevEnd) orderedDisjoint = false;
    prevEnd = end;
    activePhases.push(phase);
  }
  const firstPhaseStart: number = activePhases[0]?.interval.start ?? Infinity;
  const lastActiveEnd: number =
    activePhases[activePhases.length - 1]?.interval.end ?? -Infinity;

  // Pre-filter qualifying violations and gather only the bodies that actually need moment indexing.
  const activeViolations: AutoMovieKinematicsBaseChecking.IViolation[] = [];
  const neededBodies: Set<number> = new Set();
  for (let i: number = firstScaled; i < violations.length; ++i) {
    const violation: IClockViolation = violations[i]!;
    if (violation.duration !== undefined) {
      (direct ??= new Set()).add(violation.duration);
      continue;
    }
    if (activePhases.length === 0) continue;
    const { of, bodies, interval, certain = 0 } = violation;
    if (of.type !== "limit" || !needsTime({ of, certain })) continue;
    if (
      orderedDisjoint &&
      !overlapsTimeline(
        interval,
        firstPhaseStart,
        lastActiveEnd,
        lastPhaseEnd,
      )
    )
      continue;
    activeViolations.push(violation);
    for (let b: number = 0; b < bodies.length; ++b)
      neededBodies.add(bodies[b]!);
  }
  if (activeViolations.length === 0) return direct === undefined ? [] : [...direct];

  const { byBody, ramps }: IIndexedBodies =
    neededBodies.size === 0
      ? { byBody: new Map(), ramps: [] }
      : indexBodyMoments(staging, seconds, neededBodies);
  const mergedCache: Map<string, readonly IIndexedMoment[]> = new Map();

  const asked: Map<
    string,
    {
      readonly from: number;
      readonly to: number;
      readonly start: number;
      readonly length: number;
      readonly more: number;
      readonly limit: IAutoMovieStagingOpponentLimit;
    }
  > = new Map();

  const recordSpan = (
    from: number,
    start: number,
    to: number,
    end: number,
    limit: IAutoMovieStagingOpponentLimit,
    certain: number,
  ): void => {
    if (!(end > start)) return;
    const length: number = end - start;
    const more: number = missingTime(
      limit.limit.value + certain,
      limit.limit.value,
      limit.field === "speed" ? 1 : 2,
      length,
    );
    const key: string = `${from}/${to}/${start}/${end}`;
    if (more > (asked.get(key)?.more ?? 0))
      asked.set(key, { from, to, start, length, more, limit });
  };

  const visitPhase = (
    phase: IAutoMovieResolvedPhase,
    owned: readonly IIndexedMoment[],
    interval: IAutoMovieMotionInterval,
    limit: IAutoMovieStagingOpponentLimit,
    certain: number,
  ): void => {
    const { start: phaseStart, end: phaseEnd } = phase.interval;
    const lo: number =
      owned.length === 0 ? 0 : upperBound(owned, phaseStart, 0, owned.length);
    const hi: number =
      lo >= owned.length ? lo : lowerBound(owned, phaseEnd, lo, owned.length);
    // Moments of one second share a phase border. The time belongs to those of the body's own statements.
    const first: number = owned[lo - 1]?.second === phaseStart
      ? owned[lo - 1]!.moment
      : phase.from;
    const last: number = owned[hi]?.second === phaseEnd
      ? owned[hi]!.moment
      : phase.to;
    if (interval.start === interval.end) {
      const point: number = interval.start;
      if (point === phaseEnd) {
        if (phaseEnd !== lastPhaseEnd) return;
        const left: IIndexedMoment | undefined =
          hi > lo ? owned[hi - 1] : undefined;
        recordSpan(
          left !== undefined ? left.moment : first,
          left !== undefined ? left.second : phaseStart,
          last,
          phaseEnd,
          limit,
          certain,
        );
        return;
      }
      const idx: number = upperBound(owned, point, lo, hi);
      const from: number =
        idx > lo ? owned[idx - 1]!.moment : first;
      const start: number =
        idx > lo ? owned[idx - 1]!.second : phaseStart;
      const to: number = idx < hi ? owned[idx]!.moment : last;
      const end: number = idx < hi ? owned[idx]!.second : phaseEnd;
      recordSpan(from, start, to, end, limit, certain);
      return;
    }

    const firstIdx: number = upperBound(owned, interval.start, lo, hi);
    for (let k: number = firstIdx; k <= hi; ++k) {
      const from: number = k === lo ? first : owned[k - 1]!.moment;
      const start: number = k === lo ? phaseStart : owned[k - 1]!.second;
      if (!(start < interval.end)) break;
      const to: number = k === hi ? last : owned[k]!.moment;
      const end: number = k === hi ? phaseEnd : owned[k]!.second;
      if (interval.start < end)
        recordSpan(from, start, to, end, limit, certain);
    }
  };

  for (let i: number = 0; i < activeViolations.length; ++i) {
    const { of, bodies, interval, certain = 0 } = activeViolations[i]!;
    if (of.type !== "limit") continue;
    const miss: AutoMovieKinematicsBaseChecking.IViolation & Partial<Pick<AutoMovieKinematicsBaseChecking.IMiss, "reads">> = activeViolations[i]!;
    const isRamp: boolean = ramps.some(
      ({ body, part, start, end, owner, axis, unique }): boolean =>
        body === of.body && part === of.part &&
        (unique || (miss.reads?.length === 1 && miss.reads[0]!.body === owner &&
          miss.reads[0]!.coordinates.length === 1 && miss.reads[0]!.coordinates[0] === axis)) &&
        start - tolerance <= interval.start && interval.end <= end + tolerance,
    );
    if (isRamp) continue;
    const owned: readonly IIndexedMoment[] = resolveOwnedMoments(
      bodies,
      byBody,
      mergedCache,
    );
    if (orderedDisjoint) {
      if (interval.start === interval.end) {
        const point: number = interval.start;
        if (point === lastPhaseEnd) {
          const last: IAutoMovieResolvedPhase =
            activePhases[activePhases.length - 1]!;
          if (
            last.interval.end === lastPhaseEnd &&
            last.interval.start <= point
          )
            visitPhase(last, owned, interval, of, certain);
        } else {
          const idx: number = firstPhaseEndingAfter(activePhases, point);
          if (idx < activePhases.length) {
            const phase: IAutoMovieResolvedPhase = activePhases[idx]!;
            if (phase.interval.start <= point)
              visitPhase(phase, owned, interval, of, certain);
          }
        }
      } else {
        const idx: number = firstPhaseEndingAfter(activePhases, interval.start);
        for (let p: number = idx; p < activePhases.length; ++p) {
          const phase: IAutoMovieResolvedPhase = activePhases[p]!;
          if (!(phase.interval.start < interval.end)) break;
          visitPhase(phase, owned, interval, of, certain);
        }
      }
    } else {
      for (let p: number = 0; p < activePhases.length; ++p) {
        const phase: IAutoMovieResolvedPhase = activePhases[p]!;
        if (!phaseOverlaps(phase.interval, lastPhaseEnd, interval)) continue;
        visitPhase(phase, owned, interval, of, certain);
      }
    }
  }

  const ordered = [...asked.values()].sort((a, b) => a.start - b.start);
  const result: IAskedDuration[] = direct === undefined ? [] : [...direct];
  for (let i: number = 0; i < ordered.length; ++i) {
    const { from, to, length, more, limit } = ordered[i]!;
    if (more <= tolerance) continue;
    result.push({
      bound: {
        from,
        to,
        least: length + more,
        most: Infinity,
        prefers: null,
        statement: null,
        limit,
      },
      statement: -1,
    });
  }
  return result;
}

interface IIndexedMoment {
  readonly moment: number;
  readonly second: number;
  readonly order: number;
}

/** The time in which a ramp of stated seconds alone moves one coordinate. */
interface IStillRamp {
  readonly body: string;

  /** The coordinate as its limits name it. */
  readonly part: string;
  readonly owner: number;
  readonly axis: number;
  readonly unique: boolean;

  readonly start: number;
  readonly end: number;
}

/** What one scan of the statements finds of the bodies that exceed a limit. */
interface IIndexedBodies {
  readonly byBody: ReadonlyMap<number, readonly IIndexedMoment[]>;
  readonly ramps: readonly IStillRamp[];
}

const EMPTY_MOMENTS: readonly IIndexedMoment[] = [];

function overlapsTimeline(
  interval: IAutoMovieMotionInterval,
  firstStart: number,
  lastEnd: number,
  lastPhaseEnd: number,
): boolean {
  if (interval.start === interval.end) {
    const point: number = interval.start;
    return (
      firstStart <= point &&
      (point < lastEnd || (lastEnd === lastPhaseEnd && point === lastEnd))
    );
  }
  return firstStart < interval.end && interval.start < lastEnd;
}

function phaseOverlaps(
  phase: IAutoMovieMotionInterval,
  lastPhaseEnd: number,
  interval: IAutoMovieMotionInterval,
): boolean {
  if (interval.start === interval.end) {
    const point: number = interval.start;
    return (
      phase.start <= point &&
      (point < phase.end || (phase.end === lastPhaseEnd && point === phase.end))
    );
  }
  return phase.start < interval.end && interval.start < phase.end;
}

/** First index in `[lo, hi)` whose `second > value`, or `hi` if none. */
function upperBound(
  moments: readonly IIndexedMoment[],
  value: number,
  lo: number,
  hi: number,
): number {
  let left: number = lo;
  let right: number = hi;
  while (left < right) {
    const mid: number = (left + right) >>> 1;
    if (moments[mid]!.second <= value) left = mid + 1;
    else right = mid;
  }
  return left;
}

/** First index in `[lo, hi)` whose `second >= value`, or `hi` if none. */
function lowerBound(
  moments: readonly IIndexedMoment[],
  value: number,
  lo: number,
  hi: number,
): number {
  let left: number = lo;
  let right: number = hi;
  while (left < right) {
    const mid: number = (left + right) >>> 1;
    if (moments[mid]!.second < value) left = mid + 1;
    else right = mid;
  }
  return left;
}

function collectNeededFrameBodies(
  frame: IAutoMovieResolvedFrame,
  neededBodies: ReadonlySet<number>,
  into: Set<number>,
): void {
  if (frame.type === "derived") {
    for (let i: number = 0; i < frame.bodies.length; ++i) {
      const body: number = frame.bodies[i]!;
      if (neededBodies.has(body)) into.add(body);
    }
    for (let i: number = 0; i < frame.of.length; ++i)
      collectNeededFrameBodies(frame.of[i]!, neededBodies, into);
    return;
  }
  if (frame.body !== -1 && neededBodies.has(frame.body)) into.add(frame.body);
}

/** The ramps of a base that stands still in a coordinate and takes over in stated seconds. */
function listStillRamps(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  { statement, coordinates, from }: IAutoMovieResolvedStatement,
  names: Map<number, Set<string>>,
  seconds: Float64Array,
  until: number,
): readonly IStillRamp[] {
  if (
    statement.type !== "base" ||
    typeof statement.ramp !== "number" ||
    statement.ramp === 0
  )
    return [];
  const { ramp, keys } = statement;
  const values: Map<number, { readonly body: number; readonly value: number; still: boolean }> = new Map();
  let next: number = 0;
  for (const key of keys)
    for (const { value, rate = 0 } of key.values) {
      const { body, coordinates: named }: IAutoMovieResolvedCoordinateUse = coordinates[next++]!;
      for (const coordinate of named) {
        const known = values.get(coordinate);
        if (known === undefined)
          values.set(coordinate, { body, value, still: rate === 0 });
        else if (known.value !== value || rate !== 0) known.still = false;
      }
    }
  const start: number = seconds[from]!;
  return [...values].flatMap((
    [coordinate, { body, still }],
  ): readonly IStillRamp[] => {
    if (!still) return [];
    const { id, rig } = bodies[body]!;
    const { speed, acceleration } = coordinateLimits(id, rig, coordinate);
    const limit: IAutoMovieStagingOpponentLimit | null = speed ?? acceleration;
    if (!limit) return [];
    // A single joint "motor.turn" and axis "turn" of "motor" have the
    // same display name. Only explicit coordinate reads disambiguate it.
    let duplicates = names.get(body);
    if (!duplicates) {
      duplicates = new Set();
      const seen = new Set<string>();
      for (const i of rig.coordinates.keys()) {
        const name = coordinateName(rig, i);
        if (seen.has(name)) duplicates.add(name);
        seen.add(name);
      }
      names.set(body, duplicates);
    }
    return [{
      body: id, part: limit.part, start, end: Math.min(start + ramp, until),
      owner: body, axis: coordinate, unique: !duplicates.has(limit.part),
    }];
  });
}

function indexBodyMoments(
  staging: Pick<IAutoMovieResolvedStaging, "bodies" | "statements">,
  seconds: Float64Array,
  neededBodies: ReadonlySet<number>,
): IIndexedBodies {
  const { statements } = staging;
  const ramps: IStillRamp[] = [];
  const names = new Map<number, Set<string>>();
  const byBodySeconds: Map<number, Map<number, IIndexedMoment>> = new Map();
  const touched: Set<number> = new Set();
  let order: number = 0;

  const recordMoment = (moment: number): void => {
    const raw: number | undefined = seconds[moment];
    if (raw === undefined || raw === Infinity) return;
    const second: number = raw === 0 ? 0 : raw;
    const rank: number = order++;
    for (const body of touched) {
      let entries: Map<number, IIndexedMoment> | undefined =
        byBodySeconds.get(body);
      if (entries === undefined) {
        entries = new Map();
        byBodySeconds.set(body, entries);
      }
      if (!entries.has(second))
        entries.set(second, { moment, second, order: rank });
    }
  };

  for (let s: number = 0; s < statements.length; ++s) {
    const one: IAutoMovieResolvedStatement = statements[s]!;
    const { type } = one.statement;
    if (type === "instant") continue;
    touched.clear();
    for (let i: number = 0; i < one.bodies.length; ++i) {
      const body: number = one.bodies[i]!;
      if (neededBodies.has(body)) touched.add(body);
    }
    for (let i: number = 0; i < one.coordinates.length; ++i) {
      const body: number = one.coordinates[i]!.body;
      if (neededBodies.has(body)) touched.add(body);
    }
    for (let i: number = 0; i < one.frames.length; ++i)
      collectNeededFrameBodies(one.frames[i]!, neededBodies, touched);
    if (touched.size === 0) continue;

    const span = one.cuts.length
      ? statementInterval(one, { seconds })
      : undefined;
    if (span === null) continue;
    if (type === "base") {
      const until = span?.end ??
        Math.min(seconds[one.to] ?? Infinity, seconds[1]!);
      ramps.push(...listStillRamps(staging, one, names, seconds, until));
    }
    recordMoment(one.from);
    if (one.to !== one.from) {
      const end = span && span.end < seconds[one.to]!
        ? one.cuts.find((cut) => seconds[cut] === span.end)
        : one.to;
      if (end !== undefined) recordMoment(end);
    }
    for (let m: number = 0; m < one.moments.length; ++m)
      if (!span || seconds[one.moments[m]!]! <= span.end)
        recordMoment(one.moments[m]!);
  }

  const byBody: Map<number, readonly IIndexedMoment[]> = new Map();
  for (const [body, entries] of byBodySeconds) {
    const sorted: IIndexedMoment[] = [...entries.values()].sort(
      (a, b) => a.second - b.second,
    );
    byBody.set(body, sorted);
  }
  return { byBody, ramps };
}

function resolveOwnedMoments(
  bodies: Int32Array,
  byBody: ReadonlyMap<number, readonly IIndexedMoment[]>,
  mergedCache: Map<string, readonly IIndexedMoment[]>,
): readonly IIndexedMoment[] {
  if (bodies.length === 0) return EMPTY_MOMENTS;
  if (bodies.length === 1) return byBody.get(bodies[0]!) ?? EMPTY_MOMENTS;

  const present: number[] = [];
  for (let i: number = 0; i < bodies.length; ++i) {
    const body: number = bodies[i]!;
    if (!byBody.has(body) || present.includes(body)) continue;
    present.push(body);
  }
  if (present.length === 0) return EMPTY_MOMENTS;
  if (present.length === 1) return byBody.get(present[0]!)!;

  present.sort((a, b) => a - b);
  const key: string = present.join(",");
  const cached: readonly IIndexedMoment[] | undefined = mergedCache.get(key);
  if (cached !== undefined) return cached;

  let merged: readonly IIndexedMoment[] = byBody.get(present[0]!)!;
  for (let i: number = 1; i < present.length; ++i)
    merged = mergeTwo(merged, byBody.get(present[i]!)!);
  mergedCache.set(key, merged);
  return merged;
}

function mergeTwo(
  left: readonly IIndexedMoment[],
  right: readonly IIndexedMoment[],
): readonly IIndexedMoment[] {
  const out: IIndexedMoment[] = [];
  let i: number = 0;
  let j: number = 0;
  while (i < left.length && j < right.length) {
    const a: IIndexedMoment = left[i]!;
    const b: IIndexedMoment = right[j]!;
    if (a.second < b.second) {
      out.push(a);
      ++i;
    } else if (b.second < a.second) {
      out.push(b);
      ++j;
    } else {
      out.push(a.order <= b.order ? a : b);
      ++i;
      ++j;
    }
  }
  while (i < left.length) out.push(left[i++]!);
  while (j < right.length) out.push(right[j++]!);
  return out;
}
