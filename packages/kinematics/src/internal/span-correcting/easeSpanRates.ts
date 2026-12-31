import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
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
import { scalePieces } from "../motion-addition/scalePieces";
import type { ISolvedKnot } from "./ISolvedKnot";
import { boundSpanRates } from "./boundSpanRates";
import { easeContactGap } from "./easeContactGap";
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
  if (knots.length < 3) return given;
  const freeFlags: Uint8Array = new Uint8Array(knots.length);
  let hasFreeInterior: boolean = false;
  for (let i = 1; i + 1 < knots.length; ++i) {
    if (independent(knots[i]!, body, axis)) {
      freeFlags[i] = 1;
      hasFreeInterior = true;
    }
  }
  if (!hasFreeInterior) return given;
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
    const joinsNext = i < knots.length - 1 && freeFlags[i] === 1 && !cuts.has(end);
    const canJoin = bases.length > 0 || joinsNext;
    const base = canJoin && start < end && start >= reached && end <= last && (boundaries[next] ?? Infinity) >= end
      ? under({ start, end })
      : null;
    if (base === null) {
      finish(i - 1);
      continue;
    }
    bases.push(base);
    if (!joinsNext) finish(i);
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
    let oldPeak: number | undefined;
    const negative = scalePieces(base, -1);
    const through = (chosen: Float64Array): IAutoMovieStagedCurve => {
      const coefficients = new Float64Array(4 * (to - from));
      for (let i = 0; i < to - from; ++i)
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 4 * i, times[i + 1]! - times[i]!, values[i]!, chosen[i]!, values[i + 1]!, chosen[i + 1]!);
      return { ...old, times, coefficients };
    };
    const checked = (path: IAutoMovieStagedCurve): IAutoMovieStagedCurve | null => {
      const change = addCurves(path, negative);
      const sum = addCurves(base, change);
      if (countPassed(sum, limits, tolerance) !== 0) return null;
      return peak(sum) <= (oldPeak ??= peak(old)) ? change : null;
    };
    const fitted = through(rates);
    let change = checked(fitted);
    if (!change) {
      const bounded = boundSpanRates(times, values, rates, limits);
      if (bounded) change = checked(through(bounded));
    }
    if (!change) {
      // The speed cap can exclude every single-cubic join. Split only
      // excessive gaps, keeping the fitted tangent on both sides of each key.
      const eased = easeContactGap(fitted, limits, tolerance);
      if (!eased) return;
      change = checked(eased);
      if (!change) return;
    }
    if (reached < time.start)
      pieces.push(coverTime(given, { start: reached, end: time.start }));
    pieces.push(change);
    reached = time.end;
  }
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
    high = Math.max(high, Math.abs(AutoMovieGeometryCubicPieceOperations.cubicAcceleration(coefficients, at, 0)),
      Math.abs(AutoMovieGeometryCubicPieceOperations.cubicAcceleration(coefficients, at, times[i]! - times[i - 1]!)));
  }
  return high;
}
