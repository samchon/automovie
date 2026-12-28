import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ITrackLimits } from "../approach-laying/ITrackLimits";
import { countPassed } from "../approach-laying/countPassed";
import { layApproach } from "../approach-laying/layApproach";
import { readTerm } from "../approach-laying/readTerm";
import { chainCurves } from "../curve-writing/chainCurves";
import { coverTime } from "../curve-writing/coverTime";
import { overwriteCurve } from "../curve-writing/overwriteCurve";
import { standCurve } from "../curve-writing/standCurve";
import { findingsOf } from "../finding-placing/findingsOf";
import { WORLD_FRAME } from "../frame-moving/WORLD_FRAME";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import { addCurves } from "../least-work/addCurves";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { couplingCoordinates } from "../least-work/couplingCoordinates";
import { statementInterval } from "../least-work/statementInterval";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { PLAIN_APPROACH } from "../target-solving/PLAIN_APPROACH";
import { approachOf } from "../target-solving/approachOf";
import type { ISolvedKnot } from "./ISolvedKnot";
import { easeContactGap } from "./easeContactGap";
import { easeSpanRates } from "./easeSpanRates";
import { landFreeRate } from "./landFreeRate";

/**
 * Lay the way of each coordinate that nothing asks for between two known seconds once more, now that the
 * speeds at both are known.
 *
 * A way between two targets is laid before their speeds are solved, so it goes from rest to rest, and a
 * correction would add the speeds over all of its time. A knee that a leave opens then brakes too late.
 * Where that sum passes the range or a limit, the way is laid from both values and both speeds together, and
 * the correction is what it differs from the movement below.
 *
 * What a base, another statement, a run, a lock, a lift, a solve between both seconds or a stated pace shapes keeps
 * its shape.
 *
 * @param below The movement of the coordinates without this correction and before any stop.
 * @param part The correction of one body.
 * @param seconds Those at which the coordinates are known, rising. The correction has no knot between them.
 * @param others What else was laid on the movement below.
 * @param knots The poses whose independent rates can still move if one gap alone cannot meet its limits.
 */
export function layFree(
  timed: ITimed,
  below: readonly IAutoMovieResolvedPieces[],
  part: IAutoMovieResolvedPieces,
  seconds: readonly number[],
  others?: Pick<IMovement, "corrections" | "raised" | "runs" | "locks"> & Partial<Pick<IMovement, "masses">>,
  knots: readonly ISolvedKnot[] = [],
): IAutoMovieResolvedPieces {
  const { staging, schedule, reads } = timed;
  const { body } = part;
  const { id, rig } = staging.bodies[body]!;
  const tied: ReadonlySet<number> = new Set(
    rig.couplings.flatMap((one) => couplingCoordinates(rig, one)),
  );
  const coupledAxes: Set<number> = new Set();
  for (let i: number = 0; i < rig.coordinates.length; ++i) {
    const { by } = rig.coordinates[i]!;
    if (by !== null) {
      coupledAxes.add(i);
      coupledAxes.add(by.coordinate);
    }
  }
  const beforeKnots: Set<number> = new Set();
  for (const knot of knots) if (knot.before) beforeKnots.add(knot.second);
  const arrivals: Set<number> = new Set();
  if (others?.masses?.length) {
    const loadedStarts: Set<number> = new Set();
    for (const one of others.masses)
      if (one.load !== null && one.bodies.includes(body))
        loadedStarts.add(one.interval.start);
    if (loadedStarts.size > 0)
      for (const mass of others.masses) {
        if (
          mass.load !== null ||
          mass.interval.end <= part.interval.start ||
          mass.interval.end > part.interval.end ||
          !loadedStarts.has(mass.interval.end) ||
          !mass.bodies.includes(body)
        )
          continue;
        arrivals.add(mass.interval.end);
      }
  }
  const bodyBelow: IAutoMovieResolvedPieces[] = [];
  for (const one of below) if (one.body === body) bodyBelow.push(one);
  const bodyLocksByAxis: Map<number, IAutoMovieMotionInterval[]> = new Map();
  if (others?.locks?.length)
    for (const one of others.locks) {
      if (one.body !== body) continue;
      let list: IAutoMovieMotionInterval[] | undefined = bodyLocksByAxis.get(one.coordinate);
      if (list === undefined) {
        list = [];
        bodyLocksByAxis.set(one.coordinate, list);
      }
      list.push(one.interval);
    }
  const bodyRuns: IAutoMovieMotionInterval[] = [];
  if (others?.runs?.length)
    for (const { run } of others.runs)
      for (const one of run.pieces)
        if (one.body === body) bodyRuns.push(one.interval);
  const bodyRaised: IAutoMovieResolvedPieces[] = [];
  if (others?.raised?.length)
    for (const one of others.raised) if (one.body === body) bodyRaised.push(one);
  const bodyCorrections: IAutoMovieResolvedPieces[] = [];
  if (others?.corrections?.length)
    for (const one of others.corrections)
      if (one.body === body) bodyCorrections.push(one);

  let coordinates: (IAutoMovieStagedCurve | null)[] | undefined;
  for (const [axis, given] of part.coordinates.entries()) {
    if (given === null || tied.has(axis)) continue;
    const { speed, acceleration } = coordinateLimits(id, rig, axis);
    const { least, most } = rig.coordinates[axis]!;
    const limits: ITrackLimits = {
      speed: speed?.limit.value ?? Infinity,
      acceleration: acceleration?.limit.value ?? Infinity,
      least,
      most,
    };
    if (
      limits.speed === Infinity &&
      limits.acceleration === Infinity &&
      least === -Infinity &&
      most === Infinity
    )
      continue;
    const tolerance: number = coordinateTolerance(
      rig,
      axis,
      staging.staging.tolerance,
    );
    const axisLocks: readonly IAutoMovieMotionInterval[] =
      bodyLocksByAxis.get(axis) ?? [];
    const axisUncoupled: boolean = !coupledAxes.has(axis);
    let curve: IAutoMovieStagedCurve = given;
    let tooFast: boolean = false;
    for (const [index, end] of seconds.entries()) {
      const start: number | undefined = seconds[index - 1];
      if (
        start === undefined ||
        start < part.interval.start ||
        part.interval.end < end
      )
        continue;
      const gap: IAutoMovieMotionInterval = { start, end };
      const under: IAutoMovieStagedCurve | null = curveBelow(axis, gap);
      if (under === null) continue;
      const sum: IAutoMovieStagedCurve = addCurves(
        under,
        coverTime(curve, gap),
      );
      const passed: number = countPassed(sum, limits, tolerance);
      const arrives = arrivals.has(end) && beforeKnots.has(end) &&
        axisUncoupled &&
        !axisLocks.some((interval) => interval.start < end && interval.end > start) &&
        !bodyRuns.some((interval) => interval.start < end && interval.end > start) &&
        !bodyRaised.some((one) => one.coordinates[axis] && one.interval.start < end && one.interval.end > start);
      const incoming = arrives ? landFreeRate(timed, body, axis, sum, limits) : null;
      if (!incoming && passed === 0) continue;
      let contact: IAutoMovieStagedCurve | null = null;
      if (!incoming && isShaped(axis, gap)) {
        if (!axisUncoupled || passed !== 1 || isShaped(axis, gap, true)) continue;
        contact = easeContactGap(sum, limits, tolerance);
        if (!contact) continue;
      }
      const laid: IAutoMovieStagedCurve | null = incoming ?? contact ?? layBetween(
        axis,
        sum,
        gap,
        limits,
        tolerance,
      );
      const remaining: number = laid === null
        ? passed
        : countPassed(laid, limits, tolerance);
      if (laid === null || (!incoming && remaining >= passed)) {
        tooFast ||= (passed & 1) !== 0;
        continue;
      }
      tooFast ||= (remaining & 1) !== 0;
      curve = overwriteCurve({
        kind: "scalar", before: curve, values: new Float64Array(1), time: gap, life: part.interval,
        curve: addCurves(laid, { ...under, coefficients: under.coefficients.map((
          one,
        ) => -one) }),
      });
    }
    if (tooFast && knots.length >= 3 && axisUncoupled)
      curve = easeSpanRates(timed, body, axis, knots, curve, limits, tolerance,
        (time) => isShaped(axis, time) ? null : curveBelow(axis, time));
    if (curve === given) continue;
    coordinates ??= [...part.coordinates];
    coordinates[axis] = curve;
  }
  return coordinates === undefined ? part : { ...part, coordinates };

  /** The movement below over a time, or `null` where the body has none for a part of it. */
  function curveBelow(
    axis: number,
    { start, end }: IAutoMovieMotionInterval,
  ): IAutoMovieStagedCurve | null {
    const parts: IAutoMovieStagedCurve[] = [];
    let reached: number = start;
    for (const one of bodyBelow) {
      if (
        one.interval.start >= end ||
        one.interval.end <= start
      )
        continue;
      const time: IAutoMovieMotionInterval = {
        start: Math.max(start, one.interval.start),
        end: Math.min(end, one.interval.end),
      };
      if (time.start !== reached) return null;
      parts.push(
        coverTime(
          one.coordinates[axis] ?? standCurve("scalar", [one.still[axis]!], one.interval),
          time,
        ),
      );
      reached = time.end;
    }
    return reached === end ? chainCurves(parts) : null;
  }

  /** Whether anything but the values and speeds at both ends says how a coordinate goes in a time. */
  function isShaped(
    axis: number,
    { start, end }: IAutoMovieMotionInterval,
    insideHold = false,
  ): boolean {
    const meets = (
      { start: from, end: to }: IAutoMovieMotionInterval,
    ): boolean => from < end &&
      start < to;
    return reads.bodies[body]!.coordinates[axis]!.some((number) => {
      const resolved = staging.statements[number]!;
      const { statement } = resolved;
      if (statement.type === "condition" || statement.type === "meeting") return false;
      const during: IAutoMovieMotionInterval | null = statementInterval(resolved, schedule);
      if (during === null) return false;
      if (insideHold && statement.type === "relation" && during.start <= start && end <= during.end)
        return false;
      const [before, after]: readonly [number, number] = statement.type === "relation"
        ? [statement.begin?.over ?? 0, statement.end?.over ?? 0]
        : [0, 0];
      if (meets({ start: during.start - before, end: during.end + after }))
        return true;
      const approach: ReturnType<typeof approachOf> = during.start === end ? approachOf(resolved) : null;
      if (approach === null) return false;
      const { own, pace: { peak, passes } } = approach;
      const stated = statement.type === "goal" ? statement.approach : statement.type === "relation" ? statement.begin?.approach : undefined;
      return own.length > 0 || (stated?.straight ?? 0) !== 0 || peak !== PLAIN_APPROACH.pace.peak || passes !== PLAIN_APPROACH.pace.passes;
    }) ||
      (bodyLocksByAxis.get(axis)?.some(meets) ?? false) ||
      bodyRuns.some(meets) ||
      bodyRaised.some((one) => one.coordinates[axis] !== null && meets(one.interval)) ||
      bodyCorrections.some((one) =>
        one.coordinates[axis]?.times.some((second) => start < second && second < end) ?? false);
  }

  /** A way through the values and speeds that a curve has at both ends, or `null` where none can be laid. */
  function layBetween(
    axis: number,
    { times, coefficients }: IAutoMovieStagedCurve,
    { start, end }: IAutoMovieMotionInterval,
    { speed, acceleration, least, most }: ITrackLimits,
    tolerance: number,
  ): IAutoMovieStagedCurve | null {
    const poseAt = (
      second: number,
      side: "left" | "right",
    ): IAutoMovieResolvedPose => {
      const [value, rate] = readTerm({ times, coefficients }, second, side);
      const values: Float64Array = new Float64Array(rig.coordinates.length);
      const rates: Float64Array = new Float64Array(rig.coordinates.length);
      [values[axis], rates[axis]] = [value, rate];
      return {
        bodies: [
          { body, root: WORLD_FRAME.transform, values, rates, velocity: null },
        ],
      };
    };
    const laid: ReturnType<typeof layApproach> = layApproach({
      from: poseAt(start, "right"),
      over: null,
      start,
      tolerance: staging.staging.tolerance,
      targets: [
        {
          second: end,
          pose: poseAt(end, "left"),
          through: [],
          own: [],
          beside: [],
          time: {
            begin: start,
            peak: PLAIN_APPROACH.pace.peak,
            share: null,
            stop: null,
          },
        },
      ],
      unknowns: [
        {
          body,
          root: false,
          coordinates: Int32Array.of(axis),
          tolerances: Float64Array.of(tolerance),
          speeds: Float64Array.of(speed),
          accelerations: Float64Array.of(acceleration),
          leasts: Float64Array.of(least),
          mosts: Float64Array.of(most),
        },
      ],
    });
    // One that could not keep a speed leaves a jump there.
    const curve: IAutoMovieStagedCurve | null = findingsOf(laid).length > 0
      ? null
      : (laid.value.pieces[0]?.coordinates[axis] ?? null);
    return curve && coverTime(curve, { start, end });
  }
}
