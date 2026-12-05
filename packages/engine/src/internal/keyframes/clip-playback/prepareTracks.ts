import {
  IAutoMovieChannel,
  IAutoMovieClip,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  type IAutoMovieClipShapeFault,
} from "@automovie/interface";
import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { prepareNormalizeClipTime } from "../normalizeClipTime";
import {
  AutoMovieEngineMotionValidation,
} from "../../../validation/AutoMovieEngineMotionValidation";
import { clipDurationFault } from "../../motion-validation/clipDurationFault";
import { AutoMovieEngineResolve } from "../../../resolve/AutoMovieEngineResolve";
import { prepareLerpChannelValues } from "../../animation-channels/lerpChannelValues";
import { prepareSlerpChannelValues } from "../../animation-channels/prepareSlerpChannelValues";
import type { IPreparedTrack } from "./IPreparedTrack";
import type { IPreparedTracks } from "./IPreparedTracks";

/**
 * Validate a clip once and prepare each of its tracks.
 */
export function prepareTracks(clip: IAutoMovieClip): IPreparedTracks {
  validateClipDuration(clip.duration);
  const keys: string[] = [];
  const seen: Set<string> = new Set();
  let previousClock: IPreparedTrackClock | undefined;
  let previousClockShared: boolean = false;
  const tracks: IPreparedTrack[] = clip.tracks.map(
    (track: IAutoMovieTrack): IPreparedTrack => {
      const key: string = AutoMovieEngineResolve.channelKey(track.channel);
      if (seen.has(key)) throw new Error(`duplicate track channel "${key}"`);
      seen.add(key);
      keys.push(key);
      const channel: IAutoMovieChannel = { ...track.channel };
      const start: number = track.times[0]!;
      validateTrackShape(track, key, clip.duration);
      return {
        channel,
        start,
        read: prepareTrack(track, prepareClock(track.times)),
      };
    },
  );
  return {
    keys,
    tracks,
    normalize: prepareNormalizeClipTime(
      clip.duration,
      clip.loop,
    ),
  };

  function prepareClock(
    times: readonly number[],
  ): IPreparedTrackClock | undefined {
    // One or two keys need no segment search.
    if (times.length < 3) {
      previousClock = undefined;
      return undefined;
    }
    if (
      previousClock !== undefined &&
      sameTrackTimes(previousClock.times, times)
    ) {
      // Adjacent tracks on these keys use the same segment at a given time.
      // Cache the lookup only when another channel actually shares it.
      if (!previousClockShared) {
        const segmentAt: (time: number) => number = previousClock.segmentAt;
        let lastTime: number | undefined;
        let lastSegment: number = 0;
        previousClock.segmentAt = (time: number): number => {
          if (!Object.is(lastTime, time)) {
            lastSegment = segmentAt(time);
            lastTime = time;
          }
          return lastSegment;
        };
        previousClockShared = true;
      }
      return previousClock;
    }
    const ownedTimes: number[] = times.slice();
    previousClock = {
      times: ownedTimes,
      segmentAt: AutoMovieEngineKeyframeSearch.prepareSegment(
        ownedTimes.length,
        (i: number): number => ownedTimes[i]!,
        "previous",
      ),
    };
    previousClockShared = false;
    return previousClock;
  }
}

function sameTrackTimes(
  left: readonly number[],
  right: readonly number[],
): boolean {
  if (left.length !== right.length) return false;
  for (let i: number = 0; i < left.length; ++i)
    if (!Object.is(left[i], right[i])) return false;
  return true;
}

/**
 * Prepare one track's sampling at an already-normalized `time`. Splits on
 * interpolation mode: `step` holds the left key, `linear` lerps (slerp for
 * rotations), and `cubicspline` evaluates the glTF cubic Hermite spline from
 * the keyframes' tangents.
 */
function prepareTrack(
  track: IAutoMovieTrack,
  clock: IPreparedTrackClock | undefined,
): (time: number) => number[] {
  const { values, interpolation, channel }: IAutoMovieTrack = track;
  const times: readonly number[] = clock?.times ?? track.times.slice();
  const stride: number = values.length / times.length;

  if (interpolation === "step") {
    // Three.js DiscreteInterpolant reads the held key by its flat stride
    // (7817146e973c, MIT, src/math/interpolants/DiscreteInterpolant.js).
    const ownedValues: readonly number[] = values.slice();
    const last: number = times.length - 1;
    if (last === 0) return (): number[] => ownedValues.slice();
    const spans: Float64Array = prepareStepSpans(times, clock);
    const firstTime: number = times[0]!;
    const lastTime: number = times[last]!;
    return (t: number): number[] => {
      let key: number;
      if (t <= firstTime) key = 0;
      else if (t >= lastTime) key = last;
      else {
        const lo: number = clock?.segmentAt(t) ?? 0;
        // The preceding interval owns an exact interior key. Keep the
        // normalized time comparison, including its binary64 rounding (#1054).
        const local: number = (t - times[lo]!) / spans[lo]!;
        key = local >= 1 ? lo + 1 : lo;
      }
      const offset: number = key * stride;
      return ownedValues.slice(offset, offset + stride);
    };
  }

  const cubic: boolean = interpolation === "cubicspline";
  // Stored stride per keyframe; cubicspline stores in-tangent/value/out-tangent.
  const width: number = cubic ? stride / 3 : stride;
  const rotation: boolean = AutoMovieEngineResolve.channelIsRotation(channel);

  // For cubicspline the value sits between the two tangents, offset by `width`.
  function valueAt(i: number): number[] {
    const base: number = i * stride + (cubic ? width : 0);
    return values.slice(base, base + width);
  }

  const keys: number[][] = times.map((_time, index) => valueAt(index));
  if (keys.length === 1) return (): number[] => keys[0]!.slice();
  const starts: number[] = times.slice(0, -1);
  const segments = starts.map((start, lo) => {
    const hi: number = lo + 1;
    const span: number = times[hi]! - start;
    const left: number[] = keys[lo]!;
    const right: number[] = keys[hi]!;

    const interpolate: (u: number) => number[] = cubic
      ? prepareCubicHermite(values, rotation, lo, hi, span, width, stride)
      : rotation
        ? prepareSlerpChannelValues(left, right)
        : prepareLerpChannelValues(left, right);
    return (t: number): number[] => interpolate((t - start) / span);
  });
  const last: number = times.length - 1;
  return (t: number): number[] => {
    if (t <= times[0]!) return keys[0]!.slice();
    if (t >= times[last]!) return keys[last]!.slice();
    return segments[clock?.segmentAt(t) ?? 0]!(t);
  };
}

/** Bind interval spans once for the STEP tracks sharing these times. */
function prepareStepSpans(
  times: readonly number[],
  clock: IPreparedTrackClock | undefined,
): Float64Array {
  if (clock?.stepSpans !== undefined) return clock.stepSpans;
  const spans: Float64Array = new Float64Array(times.length - 1);
  for (let lo: number = 0; lo < spans.length; ++lo)
    spans[lo] = times[lo + 1]! - times[lo]!;
  if (clock !== undefined) clock.stepSpans = spans;
  return spans;
}

/**
 * GlTF cubic-spline (Hermite) evaluation between keyframes `lo` and `hi`. Each
 * keyframe stores `[inTangent, value, outTangent]`; the spline uses `lo`'s
 * out-tangent and `hi`'s in-tangent, scaled by the segment's `span`. Rotation
 * results are renormalized (interpolated quaternions drift off the unit
 * sphere).
 */
function prepareCubicHermite(
  values: readonly number[],
  rotation: boolean,
  lo: number,
  hi: number,
  span: number,
  width: number,
  stride: number,
): (u: number) => number[] {
  const read: ((u: number) => number)[] = new Array(width);
  for (let c: number = 0; c < width; ++c) {
    const vLo: number = values[lo * stride + width + c]!;
    const bLo: number = values[lo * stride + 2 * width + c]!;
    const vHi: number = values[hi * stride + width + c]!;
    const aHi: number = values[hi * stride + c]!;
    read[c] = AutoMovieEngineMath.prepareCubicHermiteValue(
      vLo,
      bLo,
      vHi,
      aHi,
      span,
    );
  }
  return rotation
    ? (u) => normalizeQuatArray(read.map((part) => part(u)))
    : (u) => read.map((part) => part(u));
}

function normalizeQuatArray(q: number[]): number[] {
  const n: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize({
    x: q[0]!,
    y: q[1]!,
    z: q[2]!,
    w: q[3]!,
  });
  return [n.x, n.y, n.z, n.w];
}

/**
 * The clip's own duration. Duration comes from the shared contract
 * (clipDurationFault), so the artifact gate that exists to spare a
 * consumer this throw refuses exactly what would reach it (#1353).
 */
function validateClipDuration(duration: number): void {
  const fault: IAutoMovieClipShapeFault | null = clipDurationFault(duration);
  if (fault !== null) throw new Error(`sampleClip clip ${fault.message}`);
}

/**
 * One track's keyframe payload, read through the shared contract. The sampler
 * throws its FIRST fault: reaching an unreadable track means every gate in
 * front of this one let it through, which is an engine defect rather than an
 * authoring one, and one sentence is what a stack trace can carry (#1353).
 */
function validateTrackShape(
  track: IAutoMovieTrack,
  key: string,
  duration: number,
): void {
  const fault: IAutoMovieClipShapeFault = AutoMovieEngineMotionValidation.clipTrackShapeFaults(
    track,
    duration,
  )[0];
  if (fault !== undefined) throw new Error(`track "${key}" ${fault.message}`);
}

interface IPreparedTrackClock {
  times: readonly number[];
  segmentAt: (time: number) => number;
  stepSpans?: Float64Array;
}
