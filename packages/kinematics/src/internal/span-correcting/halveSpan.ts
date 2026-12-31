import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingReportRound,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { distinctSeconds } from "../curve-writing/distinctSeconds";
import { isOneSecond } from "../curve-writing/isOneSecond";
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
 * No new second comes nearer to a solved one than the accuracy of a solve can tell apart. There the way between
 * both poses would show what the solves leave open and not the movement. A time that has no room for two such
 * parts is not divided, and what is missed in it is told. A bend that lies nearer is taken at the least distance,
 * unless the cubic up to there could not follow it either. Then it is an event of its own.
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
 * @param apart The least time between two solved seconds that a solve can tell apart.
 * @param releases The return to the free drive by generated contact goal.
 */
export function halveSpan(
  work: ISpanWork,
  violations: readonly IViolation[],
  ids: readonly string[],
  tolerance?: Pick<IAutoMovieTolerance, "distance" | "angle"> & {
    readonly time?: number;
  },
  cornersOf?: (
    statement: number,
    within: IAutoMovieMotionInterval,
    worst: number,
    apart?: number,
  ) => readonly number[],
  splits?: ReadonlyMap<IViolation, IAutoMovieMotionInterval>,
  apart: number = 0,
  releases?: ReadonlyMap<number, number>,
): IHalving {
  const timeTolerance: number | undefined = tolerance?.time;
  const minApart: number = Math.max(apart, timeTolerance ?? 0);
  // A rejected split still consumed its subdivision. Check both sides
  // without asking for that same pose again on the unchanged movement.
  const solved: readonly number[] = distinctSeconds([
    ...work.knots.map(({ second }) => second),
    ...(work.unjoined ?? []),
    work.span.interval.start,
    work.span.interval.end,
  ]);
  // Precompute exact halving counts across every consecutive `solved` gap in a single
  // O(|halved| log |solved| + |solved|) difference-array pass (#7908), avoiding an O(|halved|)
  // filter scan per violation.
  const gapCount: number = Math.max(0, solved.length - 1);
  const dividedAt: Int32Array = new Int32Array(gapCount);
  const gapIndexByStart: Map<number, number> = new Map();
  for (let k: number = 0; k < gapCount; ++k) gapIndexByStart.set(solved[k]!, k);
  if (gapCount > 0 && work.halved.length > 0) {
    const diff: Int32Array = new Int32Array(gapCount + 1);
    for (let h: number = 0; h < work.halved.length; ++h) {
      const { start: hStart, end: hEnd } = work.halved[h]!;
      // First k in [0, gapCount] with solved[k] >= hStart.
      let lo: number = 0;
      let hi: number = gapCount;
      while (lo < hi) {
        const mid: number = (lo + hi) >>> 1;
        if (solved[mid]! < hStart) lo = mid + 1;
        else hi = mid;
      }
      const firstGap: number = lo;
      // First k in [firstGap, gapCount] with solved[k + 1] > hEnd.
      lo = firstGap;
      hi = gapCount;
      while (lo < hi) {
        const mid: number = (lo + hi) >>> 1;
        if (solved[mid + 1]! <= hEnd) lo = mid + 1;
        else hi = mid;
      }
      const endGap: number = lo;
      if (firstGap < endGap) {
        diff[firstGap] = diff[firstGap]! + 1;
        diff[endGap] = diff[endGap]! - 1;
      }
    }
    let running: number = 0;
    for (let k: number = 0; k < gapCount; ++k) {
      running += diff[k]!;
      dividedAt[k] = running;
    }
  }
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
  const isNearRequested = (second: number): boolean =>
    work.between.some((one) => isOneSecond(one, second, timeTolerance));
  const isGenerated = (second: number): boolean =>
    work.between.some((one) => isOneSecond(one, second));
  const rateGaps = new Map<number, IAutoMovieMotionInterval>();
  const sides = new Map<number, Map<number, number>>();
  const missedBoth = new Map<number, number[]>();
  const edges = new Map<number, Set<number>>();
  const rateLimits: { start: number; body: string; part: string }[] = [];
  let jointLimited: boolean = work.jointLimited === true;
  for (const violation of violations) {
    const around: IAutoMovieMotionInterval | null = gapAround(
      solved,
      violation.worst,
    );
    const gap: IAutoMovieMotionInterval | null = around ??
      gapBeside(solved, violation, work.unjoined);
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
    const gapIndex: number | undefined = gapIndexByStart.get(start);
    const divided: number =
      gapIndex !== undefined && solved[gapIndex + 1] === end
        ? dividedAt[gapIndex]!
        : work.halved.filter((one) => one.start <= start && end <= one.end).length;
    // A jump can keep its height while the interval containing it shrinks.
    const room: number = Math.max(minApart, ROOM * (end - start));
    const bends: readonly IBend[] = work.span.bends ?? [];
    const bend: number | null = nearestBend(
      bends,
      gap,
      violation.worst,
      minApart,
    );
    const beside: boolean = around === null;
    const stretched: "start" | "end" | null = bend === null && !beside
      ? stretchedSide(work, violation, gap)
      : null;
    const counted: number = beside || tolerance === undefined
      ? 1
      : countPieces(violation, gap, tolerance);
    if (counted === 0) continue;
    // With one free coordinate the driven rate resumes at release. Its Hermite term
    // h v s²(s - 1) peaks near the departing end and scales linearly with h. Estimate
    // a last piece for half the distance allowance and check the motion as usual.
    // A chain that can redistribute the rate needs the ordinary joint refinement.
    const release = releases?.get(violation.statement) === end &&
      work.span.unknowns.length === 1 && work.span.unknowns[0]!.coordinates.length === 1 &&
      !beside && bend === null && stretched === null && violation.worst > (start + end) / 2 &&
      violation.remains.unit === "m" && tolerance !== undefined;
    const asked: number = stretched !== null || release ? 1 : counted;
    if (!beside && violation.statement >= 0 && work.between.length && work.foldRuns === undefined &&
      divided >= HALVINGS && bend === null && (violation.remains.unit === "m" || violation.remains.unit === "deg")) {
      const seen = edges.get(violation.statement);
      if (seen) seen.add(start);
      else edges.set(violation.statement, new Set([start]));
    }
    const preferred: number = release
      ? end - Math.max(minApart, (end - start) * tolerance.distance / (2 * Math.abs(violation.remains.value)))
      : stretched === "start"
        ? start + room
        : stretched === "end"
          ? end - room
          : Math.min(end - room, Math.max(start + room, violation.worst));
    // A quarter can round back to the endpoint even when the middle is still representable.
    const second: number = bend ??
      (asked > 1 ? (start + end) / 2 : middle || preferred <= start || preferred >= end ? start + (end - start) / 2 : preferred);
    if (
      (bend === null &&
      (divided >= HALVINGS || end - start < 2 * minApart)) ||
      !isBetween(second, gap)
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
      minApart > 0 ? Math.max(2, Math.floor((end - start) / minApart)) : Infinity,
    );
    const corners: readonly number[] = bend === null && stretched === null && !beside && violation.statement >= 0
      ? spaceSeconds(
          ((minApart > 0
            ? cornersOf?.(violation.statement, gap, violation.worst, minApart)
            : cornersOf?.(violation.statement, gap, violation.worst)) ?? [])
            .filter((at) => at - start >= minApart && end - at >= minApart),
          minApart,
        )
      : [];
    const candidates: readonly number[] = bend !== null && asked > 2
      ? bendsWithin(bends, gap, violation.worst, minApart)
      : corners.length > 0
        ? corners
        : bend !== null || pieces === 2
          ? [second]
          : Array.from({ length: pieces - 1 }, (_, index) => start + ((index + 1) * (end - start)) / pieces);
    // A requested second can disappear when a lock takes over. Asking
    // for it again cannot change that solve, even for an uncharged bend.
    const seconds = distinctSeconds(candidates, timeTolerance).filter((at) =>
      isBetween(at, gap) && !isNearRequested(at),
    );
    if (seconds.length === 0) {
      ended.push({
        work: "refinement", bodies: Array.from(violation.bodies, (body) => ids[body]!),
        interval: gap, rounds: divided, remains: violation.remains,
      });
      continue;
    }
    if (!beside && violation.statement >= 0 && work.between.length > 0)
      for (const at of [start, end]) {
        const index = violation.statement;
        const seen = sides.get(at) ?? new Map<number, number>();
        sides.set(at, seen);
        const prior = seen.get(index) ?? 0;
        const mask = prior | (at === start ? 1 : 2);
        seen.set(index, mask);
        if (mask === 3 && prior !== 3 && isGenerated(at)) {
          const list = missedBoth.get(at) ?? [];
          list.push(index);
          missedBoth.set(at, list);
        }
      }
    if (!keys && of.type === "limit" && of.field === "acceleration" &&
      work.span.statements.length && (isGenerated(start) || isGenerated(end))) {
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
  // A run of the other fold can have no miss in its interior. Only
  // measured edges of the same statement can enclose such a run.
  const foldRuns: (IAutoMovieMotionInterval & { statement: number })[] = [];
  if (!seconds.length && edges.size) {
    const generated = new Set(work.between);
    for (const [statement, starts] of edges) {
      if (starts.size < 2) continue;
      let previous = -1;
      for (let i = 0; i + 1 < solved.length; ++i) {
        const at = solved[i]!;
        if (!generated.has(at)) previous = -1;
        if (!starts.has(at)) continue;
        if (previous >= 0 && i > previous + 1)
          foldRuns.push({ start: solved[previous]!, end: solved[i + 1]!, statement });
        previous = i;
      }
    }
  }
  return {
    work: seconds.length === 0
      ? foldRuns.length ? { ...work, foldRuns } : work
      : {
          ...work,
          jointLimited,
          acceleration,
          missedBoth: missedBoth.size ? missedBoth : undefined,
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

/**
 * Where to divide a time for the bend nearest to a second that one cubic cannot follow, or `null` when there is none.
 *
 * @param apart The least distance from both sides, unless a cubic over that distance could not follow the bend either.
 */
function nearestBend(
  bends: readonly IBend[],
  gap: IAutoMovieMotionInterval,
  second: number,
  apart: number,
): number | null {
  const { start, end } = gap;
  const length: number = end - start;
  const candidates: { readonly bend: IBend; readonly at: number }[] = [];
  for (const bend of bends) {
    if (!isBetween(bend.second, gap) || !straysAcross(bend, length, (bend.second - start) / length)) continue;
    const sharp: boolean = apart > 0 && straysAcross(bend, apart);
    if (!sharp && length < 2 * apart) continue;
    const at: number = sharp
      ? bend.second
      : Math.min(end - apart, Math.max(start + apart, bend.second));
    candidates.push({ bend, at });
  }
  if (candidates.length === 0) return null;
  let best = candidates[0]!;
  for (let index: number = 1; index < candidates.length; ++index) {
    const candidate = candidates[index]!;
    if (Math.abs(candidate.at - second) < Math.abs(best.at - second))
      best = candidate;
  }
  // Prefer a bend that silences the nearest candidate without being silenced by it, so a weak
  // nearby jerk transition never splits a gap before the stronger bend that eliminates it.
  if (candidates.length > 1) {
    for (let pass: number = 0; pass < candidates.length; ++pass) {
      let dominant: typeof best | null = null;
      for (const other of candidates) {
        if (other === best) continue;
        if (
          !straysAfterSplit(best.bend, other.at, gap) &&
          straysAfterSplit(other.bend, best.at, gap) &&
          (dominant === null || Math.abs(other.at - second) < Math.abs(dominant.at - second))
        ) {
          dominant = other;
        }
      }
      if (dominant === null) break;
      best = dominant;
    }
  }
  return best.at;
}

/** Whether a bend still strays across the side of `gap` containing it after splitting at `split`. */
function straysAfterSplit(
  bend: IBend,
  split: number,
  { start, end }: IAutoMovieMotionInterval,
): boolean {
  if (isOneSecond(bend.second, split)) return false;
  const sub: IAutoMovieMotionInterval = bend.second < split
    ? { start, end: split }
    : { start: split, end };
  const length: number = sub.end - sub.start;
  return isBetween(bend.second, sub) && straysAcross(bend, length, (bend.second - sub.start) / length);
}

/** Whether a second lies in a time and names neither of its ends. */
function isBetween(
  second: number,
  { start, end }: IAutoMovieMotionInterval,
): boolean {
  return start < second && second < end && !isOneSecond(start, second) && !isOneSecond(second, end);
}

/** Keep seconds in rising order with at least `apart` between successive entries. */
function spaceSeconds(
  seconds: readonly number[],
  apart: number,
): readonly number[] {
  const ordered: readonly number[] = distinctSeconds(seconds);
  if (apart <= 0 || ordered.length <= 1) return ordered;
  const kept: number[] = [ordered[0]!];
  for (let index: number = 1; index < ordered.length; ++index) {
    const second: number = ordered[index]!;
    if (second - kept[kept.length - 1]! >= apart) kept.push(second);
  }
  return kept;
}

/** The seconds at which a time is divided until one cubic can follow each part, rising. The first one is the nearest to a second. */
function bendsWithin(
  bends: readonly IBend[],
  gap: IAutoMovieMotionInterval,
  second: number,
  apart: number,
): readonly number[] {
  // Filter and sort once so sub-interval searches and pruning only touch bends inside `gap`.
  const inGap: readonly IBend[] = bends
    .filter((bend) => isBetween(bend.second, gap))
    .sort((a, b) => a.second - b.second);
  if (inGap.length === 0) return [];
  const sliceOf = (start: number, end: number): readonly IBend[] => {
    let low: number = 0;
    let high: number = inGap.length;
    while (low < high) {
      const mid: number = (low + high) >>> 1;
      if (inGap[mid]!.second <= start) low = mid + 1;
      else high = mid;
    }
    const from: number = low;
    high = inGap.length;
    while (low < high) {
      const mid: number = (low + high) >>> 1;
      if (inGap[mid]!.second < end) low = mid + 1;
      else high = mid;
    }
    return inGap.slice(from, low);
  };
  const found: number[] = [];
  const open: (readonly [gap: IAutoMovieMotionInterval, second: number])[] = [[gap, second]];
  // Each bend is taken once, because no part can hold a second that divides it.
  for (let next = open.pop(); next !== undefined; next = open.pop()) {
    const [{ start, end }, near] = next;
    const bend: number | null = nearestBend(sliceOf(start, end), { start, end }, near, apart);
    if (bend === null) continue;
    found.push(bend);
    open.push([{ start, end: bend }, (start + bend) / 2], [{ start: bend, end }, (bend + end) / 2]);
  }
  found.sort((a, b) => a - b);
  // Drop any split that became redundant once neighbouring stronger bends were placed.
  if (found.length > 1) {
    const kept: number[] = [...found];
    let pruned: boolean = true;
    while (pruned && kept.length > 1) {
      pruned = false;
      for (let index: number = kept.length - 1; index >= 0; --index) {
        const merged: IAutoMovieMotionInterval = {
          start: index === 0 ? gap.start : kept[index - 1]!,
          end: index + 1 === kept.length ? gap.end : kept[index + 1]!,
        };
        if (nearestBend(sliceOf(merged.start, merged.end), merged, kept[index]!, apart) === null) {
          kept.splice(index, 1);
          pruned = true;
        }
      }
    }
    return kept;
  }
  return found;
}

/** The time between two seconds in which another one lies, or `null` where it names one of them or lies outside. */
function gapAround(
  seconds: readonly number[],
  second: number,
): IAutoMovieMotionInterval | null {
  let lo: number = 0;
  let hi: number = seconds.length;
  while (lo < hi) {
    const mid: number = (lo + hi) >>> 1;
    if (seconds[mid]! <= second) lo = mid + 1;
    else hi = mid;
  }
  if (lo < 1 || lo >= seconds.length) return null;
  const gap: IAutoMovieMotionInterval = { start: seconds[lo - 1]!, end: seconds[lo]! };
  return isBetween(second, gap) ? gap : null;
}

/** The longer side of a missed rate, support or rejected split, if any. */
function gapBeside(
  seconds: readonly number[],
  violation: IViolation,
  unjoined?: readonly number[],
): IAutoMovieMotionInterval | null {
  const { interval, worst } = violation;
  // A rejected split is only a boundary for counting the work. A fresh
  // miss there still belongs to the curve between its two neighbours.
  const rejected = unjoined?.some((one) => isOneSecond(one, worst));
  if (!rejected && !isRateLimit(violation) && !isUnborne(violation)) return null;
  const at: number = seconds.findIndex((one) => isOneSecond(one, worst));
  const point = rejected && interval.start === interval.end;
  const beside: readonly IAutoMovieMotionInterval[] = [
    ...(at > 0 && (point || interval.start < worst) ? [{ start: seconds[at - 1]!, end: seconds[at]! }] : []),
    ...(at >= 0 && at + 1 < seconds.length && (point || worst < interval.end) ? [{ start: seconds[at]!, end: seconds[at + 1]! }] : []),
  ];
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
