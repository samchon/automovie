import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ITrackLimits } from "../approach-laying/ITrackLimits";
import { countPassed } from "../approach-laying/countPassed";
import { readTerm } from "../approach-laying/readTerm";
import { chainCurves } from "../curve-writing/chainCurves";
import { coverTime } from "../curve-writing/coverTime";
import { addCurves } from "../least-work/addCurves";
import { statementInterval } from "../least-work/statementInterval";
import type { ITimed } from "../leg-solving/ITimed";
import type { ISolvedKnot } from "./ISolvedKnot";
import { boundSpanRates } from "./boundSpanRates";
import { fitSpanRates } from "./fitSpanRates";

/**
 * Fit independent rates together where fixing them separately still leaves a joint too fast.
 * Keep both inside rates at the ends of each run. Check the actual sum after subtracting the
 * movement below, including any further knots it contributes to the difference.
 *
 * @param under The movement below one gap, or null where something already shapes it.
 */
export function easeSpanRates(
  timed: ITimed,
  body: number,
  axis: number,
  knots: readonly ISolvedKnot[],
  given: IAutoMovieStagedCurve,
  limits: ITrackLimits,
  tolerance: number,
  under: (gap: IAutoMovieMotionInterval) => IAutoMovieStagedCurve | null,
): IAutoMovieStagedCurve {
  const { staging, schedule, reads } = timed;
  const cuts = new Set<number>(timed.touches?.map(({ second }) => second));
  for (const index of timed.struck ??
    [])
    cuts.add(schedule.seconds[staging.statements[index]!.from]!);
  for (const index of reads.bodies[body]!.coordinates[axis]!) {
    const one = staging.statements[index]!;
    if (one.statement.type !== "relation" && one.statement.type !== "meeting")
      continue;
    const interval = statementInterval(one, schedule);
    if (interval !== null) {
      cuts.add(interval.start);
      cuts.add(interval.end);
    }
  }
  const pieces: IAutoMovieStagedCurve[] = [];
  const boundaries = [...cuts].sort((a, b) => a - b);
  let next: number = 0;
  const bases: IAutoMovieStagedCurve[] = [];
  let reached = given.times[0]!;
  const last = given.times.at(-1)!;
  for (let i = 1; i < knots.length; ++i) {
    const start = knots[i - 1]!.second;
    const end = knots[i]!.second;
    while (next < boundaries.length && boundaries[next]! <= start) ++next;
    const base = start < end && start >= reached && end <= last && (boundaries[next] ?? Infinity) >= end
      ? under({ start, end })
      : null;
    if (base === null) {
      finish(i - 1);
      continue;
    }
    bases.push(base);
    if (
      i === knots.length - 1 ||
      cuts.has(end) ||
      !independent(knots[i]!, body, axis)
    )
      finish(i);
  }
  if (pieces.length === 0) return given;
  if (reached < last)
    pieces.push(coverTime(given, { start: reached, end: last }));
  return chainCurves(pieces);

  function finish(to: number): void {
    const from: number = to - bases.length;
    if (bases.length >= 2) fit(from, to, chainCurves(bases));
    bases.length = 0;
  }

  function fit(from: number, to: number, base: IAutoMovieStagedCurve): void {
    const time = { start: knots[from]!.second, end: knots[to]!.second };
    const old = addCurves(base, coverTime(given, time));
    if ((countPassed(old, limits, tolerance) & 1) === 0) return;
    const times = Float64Array.from(
      knots.slice(from, to + 1),
      ({ second }) => second,
    );
    const values = times.map(
      (at, i) => readTerm(old, at, i === to - from ? "left" : "right")[0],
    );
    const rates = fitSpanRates(
      times,
      values,
      readTerm(old, time.start, "right")[1],
      readTerm(old, time.end, "left")[1],
    );
    const negative = { ...base, coefficients: base.coefficients.map((one) => -one) };
    const tryRates = (chosen: Float64Array): IAutoMovieStagedCurve | null => {
      const coefficients = new Float64Array(4 * (to - from));
      for (let i = 0; i < to - from; ++i)
        Cubic.writeCubicPiece(coefficients, 4 * i, times[i + 1]! - times[i]!, values[i]!, chosen[i]!, values[i + 1]!, chosen[i + 1]!);
      const change = addCurves({ ...old, times, coefficients }, negative);
      const sum = addCurves(base, change);
      return countPassed(sum, limits, tolerance) === 0 && peak(sum) <= peak(old) ? change : null;
    };
    let change = tryRates(rates);
    if (!change) {
      const bounded = boundSpanRates(times, values, rates, limits);
      if (!bounded) return;
      change = tryRates(bounded);
      if (!change) return;
    }
    if (reached < time.start)
      pieces.push(coverTime(given, { start: reached, end: time.start }));
    pieces.push(change);
    reached = time.end;
  }
}

/**
 * Fit independent rates together on a clear-lift span when fixed endpoint rates
 * exceed acceleration limits. Outer endpoint values and rates stay fixed; interior
 * lift knots keep their solved values and only bow away from the contact side so
 * solved clearance never decreases.
 */
export function easeClearRates(
  timed: ITimed,
  body: number,
  axis: number,
  seconds: readonly number[],
  knots: readonly ISolvedKnot[],
  given: IAutoMovieStagedCurve,
  limits: ITrackLimits,
  tolerance: number,
  under: (gap: IAutoMovieMotionInterval) => IAutoMovieStagedCurve | null,
): IAutoMovieStagedCurve {
  const cuts = collectCuts(timed, body, axis);
  const knotBySecond = new Map<number, ISolvedKnot>();
  for (const knot of knots) knotBySecond.set(knot.second, knot);
  const freeInterior = (second: number): boolean => {
    if (cuts.has(second)) return false;
    const knot = knotBySecond.get(second);
    if (!knot) return false;
    return !knot.before && !knot.yields?.length && !knot.carried?.length;
  };
  const pieces: IAutoMovieStagedCurve[] = [];
  const boundaries = [...cuts].sort((a, b) => a - b);
  let next: number = 0;
  const bases: IAutoMovieStagedCurve[] = [];
  let reached = given.times[0]!;
  const last = given.times.at(-1)!;
  for (let i = 1; i < seconds.length; ++i) {
    const start = seconds[i - 1]!;
    const end = seconds[i]!;
    while (next < boundaries.length && boundaries[next]! <= start) ++next;
    const base = start < end && start >= reached && end <= last && (boundaries[next] ?? Infinity) >= end
      ? under({ start, end })
      : null;
    if (base === null) {
      finish(i - 1);
      continue;
    }
    bases.push(base);
    if (i === seconds.length - 1 || !freeInterior(end)) finish(i);
  }
  if (pieces.length === 0) return given;
  if (reached < last)
    pieces.push(coverTime(given, { start: reached, end: last }));
  return chainCurves(pieces);

  function finish(to: number): void {
    const from: number = to - bases.length;
    if (bases.length >= 2) fit(from, to, chainCurves(bases));
    bases.length = 0;
  }

  function fit(from: number, to: number, base: IAutoMovieStagedCurve): void {
    const time = { start: seconds[from]!, end: seconds[to]! };
    const old = addCurves(base, coverTime(given, time));
    if ((countPassed(old, limits, tolerance) & 1) === 0) return;
    const count = to - from;
    const times = Float64Array.from(seconds.slice(from, to + 1));
    const values = times.map(
      (at, i) => readTerm(old, at, i === count ? "left" : "right")[0],
    );
    for (let i = 1; i < count; ++i) {
      const at = times[i]!;
      if (
        Math.abs(readTerm(old, at, "left")[1]) > 1e-9 ||
        Math.abs(readTerm(old, at, "right")[1]) > 1e-9
      )
        return;
    }
    const dir = values[1]! !== values[0]!
      ? Math.sign(values[1]! - values[0]!)
      : values[count - 1]! !== values[count]!
        ? Math.sign(values[count - 1]! - values[count]!)
        : 0;
    if (dir === 0) return;
    const rates = fitSpanRates(
      times,
      values,
      readTerm(old, time.start, "right")[1],
      readTerm(old, time.end, "left")[1],
    );
    const negative = { ...base, coefficients: base.coefficients.map((one) => -one) };
    const tryRates = (chosen: Float64Array): IAutoMovieStagedCurve | null => {
      const coefficients = new Float64Array(4 * count);
      for (let i = 0; i < count; ++i) {
        const h = times[i + 1]! - times[i]!;
        Cubic.writeCubicPiece(coefficients, 4 * i, h, values[i]!, chosen[i]!, values[i + 1]!, chosen[i + 1]!);
        const range = Cubic.cubicRange(coefficients, 4 * i, 0, h);
        if (dir > 0) {
          if (range.least < Math.min(values[i]!, values[i + 1]!) - tolerance) return null;
        } else if (range.greatest > Math.max(values[i]!, values[i + 1]!) + tolerance)
          return null;
      }
      const change = addCurves({ ...old, times, coefficients }, negative);
      const sum = addCurves(base, change);
      return countPassed(sum, limits, tolerance) === 0 && peak(sum) <= peak(old) ? change : null;
    };
    let change = tryRates(rates);
    if (!change) {
      const bounded = boundSpanRates(times, values, rates, limits);
      if (!bounded) return;
      change = tryRates(bounded);
      if (!change) return;
    }
    if (reached < time.start)
      pieces.push(coverTime(given, { start: reached, end: time.start }));
    pieces.push(change);
    reached = time.end;
  }
}

function collectCuts(timed: ITimed, body: number, axis: number): Set<number> {
  const { staging, schedule, reads } = timed;
  const cuts = new Set<number>(timed.touches?.map(({ second }) => second));
  for (const index of timed.struck ?? [])
    cuts.add(schedule.seconds[staging.statements[index]!.from]!);
  for (const index of reads.bodies[body]!.coordinates[axis]!) {
    const one = staging.statements[index]!;
    if (one.statement.type !== "relation" && one.statement.type !== "meeting")
      continue;
    const interval = statementInterval(one, schedule);
    if (interval !== null) {
      cuts.add(interval.start);
      cuts.add(interval.end);
    }
  }
  return cuts;
}

/** A second can change its rate only if no other part takes it and the solve left that column free. */
function independent(knot: ISolvedKnot, body: number, axis: number): boolean {
  if (knot.before || knot.yields?.length || knot.carried?.length) return false;
  let free: number = -1;
  for (const [index, part] of knot.asked.entries()) {
    let offset: number = 0;
    for (const unknown of part.unknowns) {
      if (unknown.root) offset += 6;
      if (unknown.body === body) {
        if (free !== -1) return false;
        const column = unknown.coordinates.indexOf(axis);
        if (
          column < 0 ||
          !knot.parts[index]?.freeRates?.includes(offset + column)
        )
          return false;
        free = index;
      }
      offset += unknown.coordinates.length;
    }
  }
  return free >= 0 && !knot.asked.some(({ after }) => after.includes(free));
}

/** Absolute acceleration is greatest at a cubic's ends. */
function peak({ times, coefficients }: IAutoMovieStagedCurve): number {
  let high: number = 0;
  for (let i = 1; i < times.length; ++i) {
    const at = 4 * (i - 1);
    high = Math.max(high, Math.abs(Cubic.cubicAcceleration(coefficients, at, 0)),
      Math.abs(Cubic.cubicAcceleration(coefficients, at, times[i]! - times[i - 1]!)));
  }
  return high;
}
