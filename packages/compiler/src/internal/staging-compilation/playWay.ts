import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRigCarrier,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type {
  AutoMovieKinematicsPathLaying,
  AutoMovieKinematicsPathPlaying,
  AutoMovieKinematicsPathTiming,
} from "@automovie/kinematics";

import type { IPasses } from "./IPasses";
import type { IPlayedWay } from "./IPlayedWay";
import type { IWay } from "./IWay";
import { lineCurve } from "./lineCurve";
import { slopeOnWay } from "./slopeOnWay";
import { stagingFinding } from "./stagingFinding";
import { standCurve } from "./standCurve";
import { timeWay } from "./timeWay";
import { unitOf } from "./unitOf";

/** What a way turns by beside its own direction, over its seconds. */
type Turns = Pick<AutoMovieKinematicsPathPlaying.IProps, "heading" | "bank">;

/** Give a way its seconds and write it as curves of time. */
export function playWay(props: {
  readonly passes: Pick<IPasses, "layWay" | "timeWay" | "playWay">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly way: IWay;
  readonly seconds: Float64Array;
}): IAutoMovieStagingResult<IPlayedWay> {
  const { passes, staging, way, seconds } = props;
  const resolved: IAutoMovieResolvedStatement = staging.statements[way.statement]!;
  const interval: IAutoMovieMotionInterval = { start: seconds[resolved.from]!, end: seconds[resolved.to]! };
  const duration: number = interval.end - interval.start;

  let laid: AutoMovieKinematicsPathLaying.ILaid;
  let progress: IAutoMovieStagedCurve;
  let slower: number = 0;
  if (way.laid === null) {
    // The parameter of a way that was laid over time is already the share of it.
    const shape: IAutoMovieStagingResult<AutoMovieKinematicsPathLaying.ILaid> = passes.layWay(unitOf(staging, way.statement), {
      way: {
        ...way.course,
        seconds: Float64Array.from(way.moments ?? [], (moment) => seconds[moment]! - interval.start),
      },
      tolerance: staging.staging.tolerance,
    });
    if (!shape.success) return shape;
    laid = shape.value;
    progress = lineCurve("scalar", 0, duration, [0], [1]);
  } else {
    laid = way.laid;
    const timing: IAutoMovieStagingResult<ITimedWay> = timeIn({ ...props, laid, interval });
    if (!timing.success) return timing;
    progress = timing.value.timing.progress;
    slower = timing.value.slower;
  }

  const turns: IAutoMovieStagingResult<Turns> = turnsOf(way, duration, staging);
  if (!turns.success) return turns;
  const played: IAutoMovieStagingResult<AutoMovieKinematicsPathPlaying.IPlayed> = passes.playWay(unitOf(staging, way.statement), {
    place: laid.place,
    attitude: laid.attitude,
    ...turns.value,
    progress,
    begin: interval.start,
    tolerance: staging.staging.tolerance,
  });
  if (!played.success) return played;
  const roll: number | null = rollLimit(staging, way);
  if (roll !== null && played.value.roll !== null && played.value.roll > roll) {
    const needed: number = (duration * played.value.roll) / roll;
    return {
      success: false,
      value: null,
      errors: [
        stagingFinding({
          kind: "missed",
          segments: ["during"],
          value: duration,
          expected: `About ${Number(needed.toPrecision(6))} s`,
          reason: `The bank of this way changes by ${Number(played.value.roll.toPrecision(6))} degrees per second, and its rig allows ${roll}.`,
          fix: "Give the way more time, or a wider turn.",
        }),
      ],
    };
  }
  return {
    success: true,
    value: {
      way,
      interval,
      place: played.value.place,
      attitude: played.value.attitude,
      bends: bendsOf(interval, progress),
      slower,
    },
  };
}

/** A timing with the speed at the end that it could not keep. */
interface ITimedWay {
  readonly timing: AutoMovieKinematicsPathTiming.ITiming;
  readonly slower: number;
}

/**
 * Time a way for its seconds. A stated speed at the end that asks for less time than there
 * is gives way to the greatest one that this time allows, and the seconds stay.
 */
function timeIn(props: {
  readonly passes: Pick<IPasses, "timeWay">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly way: IWay;
  readonly seconds: Float64Array;
  readonly laid: AutoMovieKinematicsPathLaying.ILaid;
  readonly interval: IAutoMovieMotionInterval;
}): IAutoMovieStagingResult<ITimedWay> {
  const { way, laid, interval, seconds } = props;
  const duration: number = interval.end - interval.start;
  const request: Parameters<typeof timeWay>[0] = {
    passes: props.passes,
    staging: props.staging,
    way,
    laid,
    duration,
    marks: way.marks.map(([point, moment]) => [point, seconds[moment]! - interval.start]),
  };
  const timing: IAutoMovieStagingResult<AutoMovieKinematicsPathTiming.ITiming> = timeWay(request);
  if (timing.success) return { success: true, value: { timing: timing.value, slower: 0 } };
  const most: number | null = way.shortest?.most ?? null;
  if (most === null || duration <= most) return timing;
  // A cubic pace from the speed at the begin covers the whole way with this last speed.
  const end: number = (3 * (1 - (slopeOnWay(laid.place, 0, way.course.start.rate) * duration) / 2)) / duration;
  if (end < 0) return timing;
  const eased: IAutoMovieStagingResult<AutoMovieKinematicsPathTiming.ITiming> = timeWay({ ...request, end });
  if (!eased.success) return timing;
  const { course } = way.course;
  const stated: number = AutoMovieGeometryVector3.length(
    (course.type === "points" ? course.points.at(-1)!.velocity : undefined) ?? { x: 0, y: 0, z: 0 },
  );
  return { success: true, value: { timing: eased.value, slower: Math.max(0, stated - end * laid.length) } };
}

/** The heading and the bank of a way that keep one number, as curves over its seconds. */
function turnsOf(way: IWay, duration: number, staging: IAutoMovieResolvedStaging): IAutoMovieStagingResult<Turns> {
  const { attitude } = way.course.course;
  if (attitude.type !== "along") return { success: true, value: { heading: null, bank: null } };
  const { heading, bank } = attitude;
  const interval: IAutoMovieMotionInterval = { start: 0, end: duration };
  for (const [name, turn] of [["heading", heading], ["bank", bank]] as const)
    if (typeof turn === "object")
      return {
        success: false,
        value: null,
        errors: [
          stagingFinding({
            kind: "unsupported",
            segments: ["course", "attitude", name],
            value: "curve",
            expected: "One number for the whole way",
            reason: `The ${name} of this way changes over time, and that is not computed yet.`,
            fix: "State one number, or divide the way where it changes.",
          }),
        ],
      };
  return {
    success: true,
    value: {
      heading: typeof heading === "number" ? standCurve("scalar", [heading], interval) : null,
      bank:
        bank === "balanced"
          ? { type: "balanced", fall: AutoMovieGeometryVector3.length(staging.staging.gravity) }
          : typeof bank === "number"
            ? standCurve("scalar", [bank], interval)
            : null,
    },
  };
}

/** The greatest speed of a bank that the rig of the way's link allows, or `null`. */
function rollLimit(staging: IAutoMovieResolvedStaging, way: IWay): number | null {
  if (way.frame.type !== "fixed" || way.frame.body === -1) return null;
  const { rig } = staging.bodies[way.frame.body]!;
  const { link } = way.frame;
  const number: number = rig.carriers.findIndex((carrier) => carrier.link === link);
  const stated: IAutoMovieRigCarrier | undefined = rig.rig.carriers?.[number];
  return stated?.roll ?? null;
}

/** Both ends and every knot of the pace between them, in seconds of the staging. */
function bendsOf(interval: IAutoMovieMotionInterval, progress: IAutoMovieStagedCurve): Float64Array {
  const inner: readonly number[] = Array.from(progress.times.subarray(1, -1), (second) => interval.start + second);
  return Float64Array.of(interval.start, ...inner, interval.end);
}
