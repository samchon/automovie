import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";
import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { AutoMovieKinematicsPathPlaying } from "../../services/AutoMovieKinematicsPathPlaying";
import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { cutCurve } from "../curve-writing/cutCurve";
import { lineCurve } from "../curve-writing/lineCurve";
import { findingsOf } from "../finding-placing/findingsOf";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IPasses } from "../leg-solving/IPasses";
import { composeWay } from "../path-playing/composeWay";
import { stretchTiming } from "../path-timing/stretchTiming";
import { missingTime } from "../schedule-setting/missingTime";
import { unitOf } from "../staging-opening/unitOf";
import type { IPlayedWay } from "./IPlayedWay";
import type { IWay } from "./IWay";
import type { IWayJoint } from "./IWayJoint";
import { keyedProgress } from "./keyedProgress";
import { readCorners } from "./readCorners";
import { rollLimit } from "./rollLimit";
import { slopeOnWay } from "./slopeOnWay";
import { timeWay } from "./timeWay";

/**
 * Give a way its seconds and write it as curves of time.
 *
 * A bank that turns faster than the rig allows is played, and told unless the time that it lacks is
 * less than the tolerance. A way without the heading or the bank that nothing states is played and
 * told as well. The same holds for the nearest way that an answer gives beside its finding.
 */
export function playWay(props: {
  readonly passes: Pick<IPasses, "layWay" | "timeWay" | "playWay" | "tell">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly way: IWay;
  readonly seconds: Float64Array;
}): IAutoMovieStagingResult<IPlayedWay> {
  const { passes, staging, way, seconds } = props;
  const resolved: IAutoMovieResolvedStatement = staging.statements[way.statement]!;
  const interval: IAutoMovieMotionInterval = {
    start: seconds[resolved.from]!,
    end: seconds[resolved.to]!,
  };
  // A call-off moves the path's own end but leaves the instant named by
  // the author alone. Time the entire way before taking the played prefix.
  const named = way.laid !== null && resolved.cuts.length > 0
    ? staging.durations.find(({ to, least, most }) => to === resolved.to && least === 0 && most === 0)
    : undefined;
  const end = named && seconds[named.from];
  const plan = end !== undefined && end < Infinity && end > interval.end
    ? { start: interval.start, end }
    : interval;
  const duration: number = plan.end - plan.start;

  let laid: AutoMovieKinematicsPathLaying.ILaid;
  let progress: IAutoMovieStagedCurve;
  let corners: Float64Array | undefined;
  let origin: number = interval.start;
  let scalar: AutoMovieKinematicsPathTiming.IScalar | undefined;
  let slower: number = 0;
  if (way.laid === null) {
    // The parameter of a way that was laid over time is already the share of it.
    const { course } = way.course;
    const at = (moment: number): number => seconds[moment]!;
    const elapsed = (second: number): number => second - interval.start;
    const points: Float64Array = Float64Array.from(way.moments ?? [], at);
    const offsets: Float64Array = interval.start === 0
      ? points
      : points.map(elapsed);
    // A shortened interval plays a prefix at the original speed.
    let span: number = duration;
    if (course.type === "points")
      for (const second of offsets)
        if (second > span && second < Infinity) span = second;
    // The interval and named points precede the attitude keys in the resolved path.
    const keys: Float64Array | null = course.type === "points" && course.attitude.type === "keyed"
      ? Float64Array.from(
          resolved.moments.subarray(-course.attitude.keys.length),
          at,
        )
      : null;
    // Keep the actual clock where the course already states its orientation.
    // Dividing two successive seconds by the span can make them identical.
    const absolute = duration > 0 && course.type === "points" &&
      (course.attitude.type === "free" || course.attitude.type === "keyed");
    const shape: IAutoMovieStagingResult<
      AutoMovieKinematicsPathLaying.ILaid,
      AutoMovieKinematicsPathLaying.ILaid | null
    > = passes.layWay(unitOf(staging, way.statement), {
      way: {
        ...way.course,
        seconds: absolute ? points : offsets,
        ...(absolute ? { clock: interval } : { duration: span }),
        keys: absolute || keys === null || interval.start === 0 ? keys : keys.map(elapsed),
      },
      tolerance: staging.staging.tolerance,
    });
    if (shape.value === null)
      return { success: false, value: null, errors: [...findingsOf(shape)] };
    findingsOf(shape).forEach((finding) => passes.tell(finding));
    laid = shape.value;
    if (course.type === "points") {
      // Play these curves on the staging clock. Only the spline parameters
      // need elapsed time. All of their knots already have absolute seconds.
      origin = 0;
      ({
        progress,
        passes: corners,
      } = keyedProgress(interval, absolute ? null : span, points, keys, laid.corners));
    } else progress = lineCurve("scalar", 0, duration, [0], [duration / span]);
  } else {
    laid = way.laid;
    const timing: IAutoMovieStagingResult<ITimedWay, ITimedWay | null> = timeIn(
      { ...props, laid, interval: plan },
    );
    if (timing.value === null)
      return { success: false, value: null, errors: [...findingsOf(timing)] };
    if (!timing.success)
      findingsOf(timing).forEach((finding) => passes.tell(finding));
    progress = timing.value.timing.progress;
    scalar = timing.value.timing.scalar;
    slower = timing.value.slower;
  }

  const turns: Turns = turnsOf(props, resolved, plan, origin);
  const answer: IAutoMovieStagingResult<
    AutoMovieKinematicsPathPlaying.IPlayed,
    AutoMovieKinematicsPathPlaying.IPlayed | null
  > = passes.playWay(unitOf(staging, way.statement), {
    place: laid.place,
    attitude: laid.attitude,
    ...turns,
    progress,
    begin: origin,
    tolerance: staging.staging.tolerance,
  });
  const played: AutoMovieKinematicsPathPlaying.IPlayed | null = answer.value;
  if (played === null)
    return { success: false, value: null, errors: [...findingsOf(answer)] };
  findingsOf(answer).forEach((finding) => passes.tell(finding));
  const limit: IAutoMovieStagingOpponentLimit | null = rollLimit(staging, way);
  // A lean that balances the turning falls with the square of the time, and its rate with the third power.
  const power: 1 | 3 = turns.bank !== null && "type" in turns.bank ? 3 : 1;
  const missing: number = limit === null || played.roll === null
    ? 0
    : missingTime(played.roll, limit.limit.value, power, duration);
  if (
    limit !== null &&
    played.roll !== null &&
    missing > staging.staging.tolerance.time
  )
    passes.tell(
      stagingFinding({
        kind: "missed",
        segments: ["during"],
        value: duration,
        expected: `About ${Number((duration + missing).toPrecision(6))} s`,
        reason: `The bank of this way changes by ${Number(played.roll.toPrecision(6))} degrees per second, and its rig allows ${limit.limit.value}. It is played as fast as that.`,
        fix: "Give the way more time, or a wider turn.",
      }),
    );
  const joints = playJoints(way, progress, interval.start, scalar);
  const crossed: IPassed =
    corners === undefined
      ? passesOf(interval, laid, progress, staging.staging.tolerance.time)
      : { seconds: corners, open: [] };
  for (const [from, to] of crossed.open)
    passes.tell(
      stagingFinding({
        kind: "undecided",
        severity: "warning",
        segments: ["course"],
        value: to - from,
        expected: "A second at which the way passes its corner",
        reason: `The way passes a corner between ${Number(from.toPrecision(12))} s and ${Number(to.toPrecision(12))} s. The stated steps reached no closer second, so none is taken for it.`,
        fix: "Give the corner a moment, or allow a coarser time tolerance.",
      }),
    );
  const prefix =(curve: IAutoMovieStagedCurve) => cutCurve(curve, interval.start, interval.end);
  return {
    success: true,
    value: {
      way,
      interval,
      joints: plan === interval ? joints : joints.map((joint) => ({ ...joint, curve: prefix(joint.curve) })),
      place: plan === interval ? played.place : prefix(played.place),
      attitude: plan === interval || played.attitude === null ? played.attitude : prefix(played.attitude),
      bends: bendsOf(interval, progress, origin),
      passes: crossed.seconds,
      slower: plan === interval ? slower : 0,
    },
  };
}

/** Keep the joint fit together. When it is too large, the ordinary pose solve takes over. */
function playJoints(
  way: IWay,
  progress: IAutoMovieStagedCurve,
  begin: number,
  scalar: AutoMovieKinematicsPathTiming.IScalar | undefined,
): readonly IWayJoint[] {
  if (way.path.pace.type !== "fastest" || !way.joints) return [];
  const joints: IWayJoint[] = [];
  for (const joint of way.joints) {
    if (scalar && way.along[scalar.track]!.curve === joint.curve) {
      const { curve } = scalar;
      joints.push({
        ...joint,
        curve: { ...curve, times: curve.times.map((time) => begin + time) },
      });
      continue;
    }
    const played = composeWay(
      joint.curve,
      progress,
      begin,
      joint.tolerance,
      joint,
    );
    if (typeof played === "number") return [];
    joints.push({ ...joint, curve: played.curve });
  }
  return joints;
}

/** What a way turns by beside its own direction, over its seconds. */
type Turns = Pick<AutoMovieKinematicsPathPlaying.IProps, "heading" | "bank" | "balance">;

/** A timing with the speed at the end that it could not keep. */
interface ITimedWay {
  readonly timing: AutoMovieKinematicsPathTiming.ITiming;
  readonly slower: number;
}

/**
 * Time a way for its seconds. A stated speed at the end that asks for less time than there
 * is gives way to the greatest one that this time allows, and the seconds stay. Of everything else that
 * the time forbids the nearest timing stands beside what is told.
 *
 * A point whose moment never comes has no second, and the way passes it when its pace leads there.
 */
function timeIn(props: {
  readonly passes: Pick<IPasses, "timeWay" | "tell">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly way: IWay;
  readonly seconds: Float64Array;
  readonly laid: AutoMovieKinematicsPathLaying.ILaid;
  readonly interval: IAutoMovieMotionInterval;
}): IAutoMovieStagingResult<ITimedWay, ITimedWay | null> {
  const { way, laid, interval, seconds } = props;
  const duration: number = interval.end - interval.start;
  const { shortest } = way;
  if (
    shortest?.scales === true &&
    way.marks.length === 0 &&
    duration >= shortest.least - props.staging.staging.tolerance.time
  )
    return { success: true, value: { timing: duration > shortest.least ? stretchTiming(shortest, duration) : shortest, slower: 0 } };
  const request: Parameters<typeof timeWay>[0] = {
    passes: props.passes,
    staging: props.staging,
    way,
    laid,
    duration,
    marks: way.marks.flatMap((
      [point, moment],
    ): readonly (readonly [number, number])[] => {
      if (seconds[moment]! < Infinity)
        return [[point, seconds[moment]! - interval.start]];
      const number: number = (way.course.skipped ?? 0) + point;
      props.passes.tell(stagingFinding({
        kind: "missing",
        segments: ["course", way.course.course.type === "points" ? "points" : "places", number],
        value: null,
        expected: "A moment that comes",
        reason: `Point ${number} lies at a moment that never comes. The way passes it when its pace leads there.`,
        fix: "Give the point a moment that happens, or none.",
      }));
      return [];
    }),
  };
  const timing: ReturnType<IPasses["timeWay"]> = timeWay(request);
  if (timing.success)
    return { success: true, value: { timing: timing.value, slower: 0 } };
  const nearest: IAutoMovieStagingResult<ITimedWay, ITimedWay | null> = {
    ...timing,
    value: timing.value === null ? null : { timing: timing.value, slower: 0 },
  };
  const most: number | null = way.shortest?.most ?? null;
  if (most === null || duration <= most) return nearest;
  // A cubic pace from the speed at the begin covers the whole way with this last speed.
  const end: number = (3 *
    (1 -
    (slopeOnWay(laid.place, 0, way.course.start.rate) *
    duration) / 2)) /
    duration;
  if (end < 0) return nearest;
  const eased: ReturnType<IPasses["timeWay"]> = timeWay({ ...request, end });
  if (!eased.success) return nearest;
  const { course } = way.course;
  const stated: number = AutoMovieGeometryVector3.length(
    (course.type === "points" ? course.points.at(-1)!.velocity : undefined) ?? { x: 0, y: 0, z: 0 },
  );
  return {
    success: true,
    value: {
      timing: eased.value,
      slower: Math.max(0, stated - end * laid.length),
    },
  };
}

/** The heading and the bank of a way as curves over its seconds, and the weight that balances it. */
function turnsOf(
  { passes, staging, way, seconds }: Parameters<typeof playWay>[0],
  { moments }: IAutoMovieResolvedStatement,
  { start, end }: IAutoMovieMotionInterval,
  origin: number,
): Turns {
  const { course } = way.path;
  const none: Turns = { heading: null, bank: null, balance: null };
  if (course.type === "rate" || course.attitude.type === "free") return none;
  const weight: AutoMovieKinematicsPathPlaying.IBalanced = {
    type: "balanced",
    fall: AutoMovieGeometryVector3.length(staging.staging.gravity),
  };
  const balance: Turns["balance"] = course.attitude.balanced ? weight : null;
  if (course.attitude.type !== "along") return { ...none, balance };
  // The moments of the interval and of the points stand before those of the turns.
  const stops: readonly { readonly at?: unknown }[] =
    course.type === "points"
      ? course.points
      : course.type === "surface"
        ? course.places
        : [];
  let next: number = 2 + stops.filter(({ at }) => at !== undefined).length;
  const turns: { -readonly [Name in keyof Turns]: Turns[Name] } = {
    ...none,
    balance,
  };
  for (const name of ["heading", "bank"] as const) {
    const turn = course.attitude[name];
    if (turn === undefined) continue;
    if (turn === "balanced") {
      turns.bank = weight;
      continue;
    }
    const keys: Int32Array = typeof turn === "number"
      ? new Int32Array(0)
      : moments.subarray(next, (next += turn.keys.length));
    const curve: IAutoMovieStagedCurve | null = AutoMovieKinematicsNumberWriting.write(
      {
        scalar: turn,
        seconds: Array.from(keys, (moment) => seconds[moment]! - origin),
        interval: { start: start - origin, end: end - origin },
      },
    );
    if (curve !== null) {
      turns[name] = curve;
      continue;
    }
    passes.tell(
      stagingFinding({
        kind: "missing",
        severity: "warning",
        segments: ["course", "attitude", name],
        value: null,
        expected: "A key at a moment that comes",
        reason: `No key of the ${name} of this way has a second, so nothing states it. The way is played without it.`,
        fix: "State a key at a moment that happens, or a plain number.",
      }),
    );
  }
  return turns;
}

/** Both ends and every knot of the pace between them, in seconds of the staging. */
function bendsOf(
  interval: IAutoMovieMotionInterval,
  progress: IAutoMovieStagedCurve,
  origin: number,
): Float64Array {
  const inner: readonly number[] = Array.from(
    progress.times.subarray(1, -1),
    (second) => origin + second,
  );
  return Float64Array.of(interval.start, ...inner.filter((second) => second < interval.end), interval.end);
}

/** The certified seconds of the passes, and each bracket whose crossing no step certified. */
interface IPassed {
  readonly seconds: Float64Array;
  readonly open: readonly (readonly [number, number])[];
}

/**
 * Seconds between both ends at which the progress passes a sharp corner or a
 * piecewise bang-bang acceleration-to-braking knee, rising. Smooth interior waypoints
 * and dense timing grids are omitted so curved arcs are not over-seeded.
 */
function passesOf(
  interval: IAutoMovieMotionInterval,
  laid: AutoMovieKinematicsPathLaying.ILaid,
  progress: IAutoMovieStagedCurve,
  timeTolerance: number,
): IPassed {
  const { times, coefficients } = progress;
  const found: number[] = [];
  const open: (readonly [number, number])[] = [];
  // Include the acceleration-to-braking knee only on simple 2- or 3-piece bang-bang profiles.
  if (times.length <= 4) {
    for (let pace: number = 1; pace < times.length - 1; ++pace) {
      const prevSpan: number = times[pace]! - times[pace - 1]!;
      if (prevSpan <= 0) continue;
      const aL: number = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(
        coefficients,
        4 * (pace - 1),
        prevSpan,
      );
      const aR: number = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(
        coefficients,
        4 * pace,
        0,
      );
      if (aL > 1e-6 && aR < -1e-6) found.push(interval.start + times[pace]!);
    }
  }
  const raw: number[] = [];
  for (const u of laid.corners)
    if (u > PASS_ROUNDING && u < 1 - PASS_ROUNDING) raw.push(u);
  if (raw.length > 0) {
    raw.sort((a, b) => a - b);
    const params: number[] = [];
    for (const u of raw)
      if (params.length === 0 || u - params.at(-1)! > PARAM_TOLERANCE)
        params.push(u);
    const corners = readCorners(params, PARAM_TOLERANCE);
    const span: number = Math.max(1, times.at(-1)! - times[0]!);
    const rootWidth: number = Math.max(
      4 * Number.EPSILON * span,
      Math.min(PASS_ROUNDING, timeTolerance * 0.01),
    );
    for (let pace: number = 0; pace < times.length - 1; ++pace) {
      const length: number = times[pace + 1]! - times[pace]!;
      if (length <= 0) continue;
      const base: number = 4 * pace;
      const c0: number = coefficients[base]!;
      const c1: number = coefficients[base + 1]!;
      const c2: number = coefficients[base + 2]!;
      const c3: number = coefficients[base + 3]!;
      const at = (u: number): number => c0 + u * (c1 + u * (c2 + u * c3));
      const turns: readonly number[] = [
        0,
        ...AutoMovieGeometryCubicPieceOperations.cubicTurns(
          coefficients,
          base,
          0,
          length,
        ),
        length,
      ];
      for (let turn: number = 1; turn < turns.length; ++turn) {
        const low: number = turns[turn - 1]!;
        const high: number = turns[turn]!;
        const first: number = at(low);
        const last: number = at(high);
        const { begin, end } = corners(first, last);
        for (let index: number = begin; index < end; ++index) {
          const knot: number = params[index]!;
          if (Math.abs(first - knot) <= PARAM_TOLERANCE)
            found.push(interval.start + times[pace]! + low);
          else if (Math.abs(last - knot) <= PARAM_TOLERANCE)
            found.push(interval.start + times[pace]! + high);
          else if (first < knot !== last < knot) {
            const crossing: number | readonly [number, number] = solveMonotoneCubic(
              c0,
              c1,
              c2,
              c3,
              knot,
              low,
              high,
              first,
              last,
              rootWidth,
            );
            if (typeof crossing === "number")
              found.push(interval.start + (times[pace]! + crossing));
            else
              open.push([
                interval.start + (times[pace]! + crossing[0]),
                interval.start + (times[pace]! + crossing[1]),
              ]);
          }
        }
      }
    }
  }
  found.sort((a, b) => a - b);
  const out: number[] = [];
  for (const second of found) {
    if (
      second <= interval.start + PASS_ROUNDING ||
      second >= interval.end - PASS_ROUNDING
    )
      continue;
    if (out.length === 0 || second - out.at(-1)! > PASS_ROUNDING)
      out.push(second);
  }
  return {
    seconds: Float64Array.from(out),
    open: open.filter(([from, to]) => to > interval.start + PASS_ROUNDING && from < interval.end - PASS_ROUNDING),
  };
}

/**
 * Solve monotone `c0 + c1*u + c2*u^2 + c3*u^3 = target` on `[low, high]` within `width`.
 * A short Newton step alone proves nothing, so both sides of its place are read. Where the steps
 * end before the bracket is that narrow, the bracket itself is returned.
 */
function solveMonotoneCubic(
  c0: number,
  c1: number,
  c2: number,
  c3: number,
  target: number,
  low: number,
  high: number,
  first: number,
  last: number,
  width: number,
): number | readonly [number, number] {
  if (c3 === 0 && c2 === 0)
    return Math.min(high, Math.max(low, (target - c0) / c1));
  const rising: boolean = last > first;
  if (c3 === 0) {
    // Quadratic: c2*u^2 + c1*u + (c0 - target) = 0 on monotone [low, high].
    const a: number = c2;
    const b: number = c1;
    const d: number = c0 - target;
    const disc: number = b * b - 4 * a * d;
    if (disc >= 0) {
      const root: number = Math.sqrt(disc);
      // Choose the numerator without cancellation and recover the other root by its product.
      const q: number = -0.5 * (b + (b < 0 ? -root : root));
      for (const u of [q / a, d / q])
        if (u >= low && u <= high && c0 + u * (c1 + u * c2) === target) return u;
    }
  }
  let lo: number = low;
  let hi: number = high;
  const below = (at: number): boolean => (c0 + at * (c1 + at * (c2 + at * c3)) < target) === rising;
  let u: number = low + ((high - low) * (target - first)) / (last - first);
  if (u <= lo || u >= hi) u = (lo + hi) / 2;
  for (let iter: number = 0; iter < PASS_NEWTON_STEPS; ++iter) {
    const val: number = c0 + u * (c1 + u * (c2 + u * c3)) - target;
    if (val === 0) return u;
    if ((val < 0) === rising) lo = u;
    else hi = u;
    if (hi - lo <= width) return (lo + hi) / 2;
    const slope: number = c1 + u * (2 * c2 + 3 * c3 * u);
    if ((rising && slope > 0) || (!rising && slope < 0)) {
      const step: number = val / slope;
      const next: number = u - step;
      if (next > lo && next < hi) {
        if (Math.abs(step) <= width) {
          const left: number = Math.max(lo, next - width / 2);
          const right: number = Math.min(hi, next + width / 2);
          if (below(left)) lo = left;
          else hi = left;
          if (below(right)) lo = Math.max(lo, right);
          else hi = Math.min(hi, right);
          if (hi - lo <= width) return (lo + hi) / 2;
        }
        u = next > lo && next < hi ? next : (lo + hi) / 2;
        continue;
      }
    }
    const mid: number = (lo + hi) / 2;
    if (mid === lo || mid === hi) return [lo, hi];
    u = mid;
  }
  return hi - lo <= width ? (lo + hi) / 2 : [lo, hi];
}

const PASS_NEWTON_STEPS = 24;
const PASS_ROUNDING = 1e-9;
const PARAM_TOLERANCE = 1e-12;
