import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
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
import { scalePieces } from "../motion-addition/scalePieces";
import { listAtoms } from "../staging-reading/listAtoms";
import { PLAIN_APPROACH } from "../target-solving/PLAIN_APPROACH";
import { approachOf } from "../target-solving/approachOf";
import type { ISolvedKnot } from "./ISolvedKnot";
import { easeClearRates } from "./easeClearRates";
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
  clearOnly: boolean = false,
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
  const bodyBelow: { piece: IAutoMovieResolvedPieces; interval: IAutoMovieMotionInterval }[] = [];
  for (const piece of below)
    if (piece.body === body) bodyBelow.push({ piece, interval: piece.interval });
  // A join preserves declaration order, even for overlapping pieces. Advance
  // only through a partition. A new axis or a rate pass can start earlier.
  const ordered = bodyBelow.every(({ interval }, i) =>
    interval.start < interval.end && (i === 0 || bodyBelow[i - 1]!.interval.end <= interval.start));
  let firstPiece = 0;
  let previousStart = -Infinity;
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
    let shapes: ReturnType<typeof readShapes> | undefined;
    const shapeOf = () => (shapes ??= readShapes(axis, axisLocks));
    const shaped = (gap: IAutoMovieMotionInterval, insideHold = false) =>
      shapeOf().shaped(gap, insideHold);
    const hasHold = (gap: IAutoMovieMotionInterval) =>
      shapeOf().hasHold(gap);
    const hasCorrection = (gap: IAutoMovieMotionInterval) =>
      shapeOf().hasCorrection(gap);
    // If a gap ends at an existing knot, the right polynomial is
    // untouched. Defer writing the disjoint left polynomials until the
    // final join. Other cuts must first restart the right polynomial.
    let parts: IAutoMovieStagedCurve[] | undefined;
    let reached = part.interval.start;
    let nextKnot = 0;
    const flush = () => {
      if (parts === undefined) return;
      if (reached < part.interval.end)
        parts.push(coverTime(curve, { start: reached, end: part.interval.end }));
      curve = chainCurves(parts);
      parts = undefined;
      reached = part.interval.start;
      nextKnot = 0;
    };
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
      const arrives = !clearOnly && arrivals.has(end) && beforeKnots.has(end) &&
        axisUncoupled &&
        !axisLocks.some((interval) => interval.start < end && interval.end > start) &&
        !bodyRuns.some((interval) => interval.start < end && interval.end > start) &&
        !bodyRaised.some((one) => one.coordinates[axis] && one.interval.start < end && one.interval.end > start);
      const incoming = arrives ? landFreeRate(timed, body, axis, sum, limits) : null;
      if (!incoming && passed === 0) continue;
      let contact: IAutoMovieStagedCurve | null = null;
      if (clearOnly) {
        if (
          !axisUncoupled ||
          passed !== 1 ||
          axisLocks.some((interval) => interval.start < end && interval.end > start) ||
          bodyRuns.some((interval) => interval.start < end && interval.end > start)
        ) {
          tooFast ||= (passed & 1) !== 0;
          continue;
        }
        contact = easeContactGap(sum, limits, tolerance);
        if (!contact) {
          tooFast = true;
          continue;
        }
      } else if (!incoming && shaped(gap)) {
        if (!axisUncoupled || passed !== 1 || shaped(gap, true)) continue;
        contact = hasHold(gap)
          ? easeContactOrCollapse(sum, gap, limits, tolerance, hasCorrection)
          : easeContactGap(sum, limits, tolerance);
        if (!contact) continue;
      }
      let laid: IAutoMovieStagedCurve | null = incoming ?? contact ?? layBetween(
        axis,
        sum,
        gap,
        limits,
        tolerance,
      );
      let remaining: number = laid === null
        ? passed
        : laid === contact
          ? 0
          : countPassed(laid, limits, tolerance);
      if (
        !incoming &&
        !contact &&
        (laid === null || remaining >= passed) &&
        axisUncoupled &&
        passed === 1
      ) {
        contact = easeContactGap(sum, limits, tolerance);
        if (contact !== null) {
          laid = contact;
          remaining = 0;
        }
      }
      if (laid === null || (!incoming && remaining >= passed)) {
        tooFast ||= (passed & 1) !== 0;
        continue;
      }
      tooFast ||= (remaining & 1) !== 0;
      // The fit ends on the left. The outgoing key belongs to the next interval.
      const repair = addCurves(
        sum.terminal ? { ...laid, terminal: sum.terminal } : laid,
        scalePieces(under, -1),
      );
      while (nextKnot < curve.times.length && curve.times[nextKnot]! < end) ++nextKnot;
      if (curve.repeats === undefined && curve.times[nextKnot] === end &&
          curve.times[0] === part.interval.start && curve.times.at(-1) === part.interval.end &&
          repair.times[0] === start && repair.times.at(-1) === end) {
        parts ??= [];
        if (reached < start) parts.push(coverTime(curve, { start: reached, end: start }));
        parts.push(repair);
        reached = end;
      } else {
        flush();
        curve = overwriteCurve({
          kind: "scalar", before: curve, values: new Float64Array(1), time: gap, life: part.interval,
          curve: repair,
        });
        nextKnot = 0;
      }
    }
    flush();
    if (!clearOnly && tooFast && knots.length >= 3 && axisUncoupled)
      curve = easeSpanRates(timed, body, axis, knots, curve, limits, tolerance,
        (time) => shaped(time) ? null : curveBelow(axis, time));
    else if (clearOnly && tooFast && seconds.length >= 3 && axisUncoupled)
      curve = easeClearRates(timed, body, axis, seconds, knots, curve, limits, tolerance,
        (time) =>
          axisLocks.some((interval) => interval.start < time.end && interval.end > time.start) ||
          bodyRuns.some((interval) => interval.start < time.end && interval.end > time.start)
            ? null
            : curveBelow(axis, time));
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
    if (ordered) {
      if (start < previousStart) firstPiece = 0;
      previousStart = start;
      while (firstPiece < bodyBelow.length && bodyBelow[firstPiece]!.interval.end <= start)
        ++firstPiece;
    }
    for (let index = firstPiece; index < bodyBelow.length; ++index) {
      const one = bodyBelow[index]!;
      if (ordered && one.interval.start >= end) break;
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
          one.piece.coordinates[axis] ?? standCurve("scalar", [one.piece.still[axis]!], one.interval),
          time,
        ),
      );
      reached = time.end;
      if (ordered && reached === end) break;
    }
    return reached === end ? chainCurves(parts) : null;
  }

  /** Only a request to repair an actual miss needs the intervals that protect a way. */
  function readShapes(axis: number, locks: readonly IAutoMovieMotionInterval[]) {
    const fixed = [...locks, ...bodyRuns];
    const holds: IAutoMovieMotionInterval[] = [];
    const goals: IAutoMovieMotionInterval[] = [];
    const bases: IAutoMovieMotionInterval[] = [];
    const edges: IAutoMovieMotionInterval[] = [];
    const approaches = new Map<number, number[]>();
    for (const number of reads.bodies[body]!.coordinates[axis]!) {
      const resolved = staging.statements[number]!;
      const { statement } = resolved;
      if (statement.type === "condition" || statement.type === "meeting") continue;
      if (
        statement.type === "addition" &&
        !listAtoms(resolved).some(
          (atom) =>
            atom.path[0] === "on" &&
            atom.path[2] !== "in" &&
            atom.type === "coordinate" &&
            atom.use.body === body &&
            atom.use.coordinates.includes(axis),
        )
      )
        continue;
      const during = statementInterval(resolved, schedule);
      if (!during) continue;
      if (statement.type === "relation") {
        const start = during.start - (statement.begin?.over ?? 0);
        const end = during.end + (statement.end?.over ?? 0);
        holds.push({ start, end });
        // Within a hold, only crossing either edge or meeting its blend
        // prevents an otherwise free contact repair.
        edges.push({ start, end: during.start }, { start: during.end, end });
      } else if (statement.type === "goal" && during.start < during.end) {
        // An interval goal is solved at knots and verified continuously after join;
        // inside the window, allow tangent-preserving acceleration easing when no
        // boundary or prescribed shape crosses the gap.
        goals.push(during);
        edges.push({ start: during.start, end: during.start }, { start: during.end, end: during.end });
      } else if (statement.type === "base") {
        // A bare base stays protected for correctSpans splitting, while a base
        // underneath an active contact hold may use easeContactGap to preserve
        // every knot and one-sided tangent without violating acceleration.
        bases.push(during);
      } else fixed.push(during);
      const list = approaches.get(during.start);
      if (list) list.push(number);
      else approaches.set(during.start, [number]);
    }
    for (const one of bodyRaised)
      if (one.coordinates[axis] !== null) fixed.push(one.interval);
    // Earlier correction knots block layBetween (which would discard interior
    // knots), but not easeContactGap (which preserves every knot and tangent).
    const correctedKnots: IAutoMovieMotionInterval[] = [];
    for (const one of bodyCorrections)
      for (const second of one.coordinates[axis]?.times ?? [])
        correctedKnots.push({ start: second, end: second });
    const stated = overlaps(fixed);
    const corrected = overlaps(correctedKnots);
    const held = overlaps(holds);
    const aimed = overlaps(goals);
    const based = overlaps(bases);
    const crossing = overlaps(edges);
    return {
      hasHold: (gap: IAutoMovieMotionInterval): boolean => held(gap),
      hasCorrection: (gap: IAutoMovieMotionInterval): boolean => corrected(gap),
      shaped: (gap: IAutoMovieMotionInterval, insideHold: boolean): boolean => {
        if (stated(gap)) return true;
        if (insideHold) {
          if (crossing(gap) || (!held(gap) && based(gap))) return true;
        } else if (held(gap) || aimed(gap) || based(gap) || corrected(gap)) return true;
        return approaches.get(gap.end)?.some((number) => {
          const resolved = staging.statements[number]!;
          const approach = approachOf(resolved);
          if (approach === null) return false;
          const { own, pace: { peak, passes } } = approach;
          const { statement } = resolved;
          const plan = statement.type === "goal" ? statement.approach :
            statement.type === "relation" ? statement.begin?.approach : undefined;
          return own.length > 0 || (plan?.straight ?? 0) !== 0 ||
            peak !== PLAIN_APPROACH.pace.peak || passes !== PLAIN_APPROACH.pace.passes;
        }) ?? false;
      },
    };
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

/**
 * Ease acceleration inside a contact hold, falling back to a single Hermite
 * cubic across the full gap when piece-by-piece easing cannot brake across a
 * short unsolved C1 base sub-piece. Never discards earlier correction knots or
 * C0 value/velocity jumps.
 */
function easeContactOrCollapse(
  sum: IAutoMovieStagedCurve,
  gap: IAutoMovieMotionInterval,
  limits: ITrackLimits,
  tolerance: number,
  hasCorrection: (gap: IAutoMovieMotionInterval) => boolean,
): IAutoMovieStagedCurve | null {
  const direct: IAutoMovieStagedCurve | null = easeContactGap(sum, limits, tolerance);
  if (direct !== null) return direct;
  const { times, coefficients } = sum;
  const pieces: number = times.length - 1;
  if (pieces <= 1 || hasCorrection(gap)) return null;
  for (let i = 1; i < pieces; ++i) {
    const prevAt: number = 4 * (i - 1);
    const prevH: number = times[i]! - times[i - 1]!;
    const vL: number = AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, prevAt, prevH);
    const rL: number = AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, prevAt, prevH);
    const nextAt: number = 4 * i;
    const vR: number = coefficients[nextAt]!;
    const rR: number = coefficients[nextAt + 1]!;
    if (
      Math.abs(vL - vR) > 1e-12 * (1 + Math.abs(vL) + Math.abs(vR)) ||
      Math.abs(rL - rR) > 1e-12 * (1 + Math.abs(rL) + Math.abs(rR))
    )
      return null;
  }
  const start: number = times[0]!;
  const end: number = times[pieces]!;
  const h: number = end - start;
  if (h <= 0) return null;
  const v0: number = coefficients[0]!;
  const r0: number = coefficients[1]!;
  const lastAt: number = 4 * (pieces - 1);
  const lastH: number = end - times[pieces - 1]!;
  const v1: number = AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, lastAt, lastH);
  const r1: number = AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, lastAt, lastH);
  const dv: number = (v1 - v0) / h;
  const single: IAutoMovieStagedCurve = {
    ...sum,
    times: Float64Array.of(start, end),
    coefficients: Float64Array.of(
      v0,
      r0,
      (3 * dv - 2 * r0 - r1) / h,
      (-2 * dv + r0 + r1) / (h * h),
    ),
  };
  return countPassed(single, limits, tolerance) === 0
    ? single
    : easeContactGap(single, limits, tolerance);
}

/** Sweep starts in order, counting a point only strictly inside a gap.
 * The independent rate pass can restart the sweep at the first knot.
 */
function overlaps(intervals: IAutoMovieMotionInterval[]) {
  if (intervals.some((one, i) => i > 0 && intervals[i - 1]!.start > one.start))
    intervals.sort((a, b) => a.start - b.start);
  let next = 0;
  let previous = -Infinity;
  let until = -Infinity;
  return ({ start, end }: IAutoMovieMotionInterval) => {
    if (end < previous) {
      next = 0;
      until = -Infinity;
    }
    previous = end;
    while (next < intervals.length && intervals[next]!.start < end)
      until = Math.max(until, intervals[next++]!.end);
    return until > start;
  };
}
