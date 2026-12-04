import {
  IAutoMovieChannel,
  IAutoMovieClip,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  type IAutoMovieClipShapeFault,
  type IAutoMovieSampledChannel,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { normalizeClipTime } from "../math/internal/normalizeClipTime";
import { AutoMovieEngineMotionValidation } from "../validation/AutoMovieEngineMotionValidation";
import { clipDurationFault } from "../validation/internal/clipDurationFault";
import { AutoMovieEngineResolve } from "./AutoMovieEngineResolve";
import { prepareLerpChannelValues } from "../internal/animation-channels/lerpChannelValues";
import { prepareSlerpChannelValues } from "../internal/animation-channels/prepareSlerpChannelValues";

/** Public operations for Auto Movie Engine Sequence. */
export namespace AutoMovieEngineSequence {
  /** The prepared sampling of one clip, its channels by place. */
  export interface ISampleClip {
    /** The channel key of each track, in track order. */
    keys: readonly string[];

    /** Each track's sampled channel at a clip-local time, in track order. */
    sample: (t: number) => IAutoMovieSampledChannel[];
  }

  /** The prepared sampling of a clip sequence, its channels by place. */
  export interface ISampleClipSequence {
    /** The channel keys of every track, in order of first appearance. */
    keys: readonly string[];

    /**
     * Each channel's winning sampled record at a shot time, in key order, or
     * `undefined` where no track of the channel has started.
     */
    sample: (t: number) => (IAutoMovieSampledChannel | undefined)[];
  }

  /**
   * Prepare every admitted track on the native playback clock.
   *
   * Repeat seams select the opening state. STEP changes at exact keys. LINEAR
   * uses quaternion slerp where declared. Cubic Hermite scales tangents by segment
   * duration and normalizes interpolated rotations. Before/after-key endpoints
   * copy authored values verbatim.
   *
   * Negative times clamp to zero or wrap for a looping clip. A zero duration
   * reads at zero. Finite linear endpoints remain sampleable when their
   * difference overflows. Malformed durations or tracks and duplicate channel
   * keys throw at preparation.
   */
  export function prepareSampleClip(clip: IAutoMovieClip): ISampleClip {
    const tracks: IPreparedTracks = prepareTracks(clip);
    return {
      keys: tracks.keys,
      sample: (t: number): IAutoMovieSampledChannel[] => {
        const time: number = tracks.normalize(t);
        return tracks.tracks.map(
          (track: IPreparedTrack): IAutoMovieSampledChannel =>
            sampleTrack(track, time),
        );
      },
    };
  }

  /**
   * Prepare each channel's latest started track, with ties by clip order.
   *
   * Select the track by the requested second before folding its clip clock.
   * Each winning record is returned at its channel's place among `keys`.
   */
  export function prepareSampleClipSequence(
    clips: readonly IAutoMovieClip[],
  ): ISampleClipSequence {
    if (clips.length === 1) {
      const clip: IPreparedTracks = prepareTracks(clips[0]!);
      return {
        keys: clip.keys,
        sample: (t: number): (IAutoMovieSampledChannel | undefined)[] => {
          let time: number | undefined;
          return clip.tracks.map(
            (track: IPreparedTrack): IAutoMovieSampledChannel | undefined => {
              if (track.start <= t) {
                time ??= clip.normalize(t);
                return sampleTrack(track, time);
              }
              return undefined;
            },
          );
        },
      };
    }
    const prepared: IPreparedTracks[] = clips.map(prepareTracks);
    const keys: string[] = [];
    const places: Map<string, number> = new Map();
    const candidates: ISampleClipSequenceCandidate[][] = [];
    prepared.forEach((clip: IPreparedTracks, clipPlace: number): void => {
      clip.tracks.forEach((track: IPreparedTrack, trackPlace: number): void => {
        const key: string = clip.keys[trackPlace]!;
        let place: number | undefined = places.get(key);
        if (place === undefined) {
          place = keys.push(key) - 1;
          places.set(key, place);
          candidates.push([]);
        }
        candidates[place]!.push({
          clip: clipPlace,
          track,
        });
      });
    });
    const selections: ((
      t: number,
    ) => ISampleClipSequenceCandidate | undefined)[] = candidates.map(
      (ordered: ISampleClipSequenceCandidate[]) => {
        ordered.sort(
          (
            left: ISampleClipSequenceCandidate,
            right: ISampleClipSequenceCandidate,
          ): number =>
            left.track.start - right.track.start || left.clip - right.clip,
        );
        const next: (t: number) => number =
          AutoMovieEngineKeyframeSearch.prepareFirstAfter(
            ordered.length,
            (index: number): number => ordered[index]!.track.start,
          );
        return (t: number): ISampleClipSequenceCandidate | undefined =>
          ordered[next(t) - 1];
      },
    );
    return {
      keys,
      sample: (t: number): (IAutoMovieSampledChannel | undefined)[] => {
        const normalized: number[] = [];
        return selections.map((select) => {
          const winner: ISampleClipSequenceCandidate | undefined = select(t);
          if (winner === undefined) return undefined;
          const source: IPreparedTracks = prepared[winner.clip]!;
          let time: number | undefined = normalized[winner.clip];
          if (time === undefined) {
            time = source.normalize(t);
            normalized[winner.clip] = time;
          }
          return sampleTrack(winner.track, time);
        });
      },
    };
  }

  /*
   * Validate a clip once and prepare each of its tracks.
   */
  function prepareTracks(clip: IAutoMovieClip): IPreparedTracks {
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
      normalize: normalizeClipTime.prepareNormalizeClipTime(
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

  function sampleTrack(
    track: IPreparedTrack,
    time: number,
  ): IAutoMovieSampledChannel {
    return { channel: { ...track.channel }, value: track.read(time) };
  }

  /*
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

    const cubic: boolean = interpolation === "cubicspline";
    // Stored stride per keyframe; cubicspline stores in-tangent/value/out-tangent.
    const stride: number = values.length / times.length;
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

      // glTF STEP holds v_k for t_k <= t < t_{k+1}: an EXACT hit on the right key
      // (the bisect tie resolves it into the segment ENDING there, localT = 1)
      // belongs to the segment STARTING at that key (#1054). The fixed sampling
      // clock lands exactly on frame-aligned keys, so without this every step
      // change played one sample late, and asymmetrically to `ease("step", 1)`.
      const interpolate: (u: number) => number[] = interpolation === "step"
        ? (u) => (u >= 1 ? right : left).slice()
        : cubic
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

  /*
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

  /*
   * The clip's own duration. Duration comes from the shared contract
   * (clipDurationFault), so the artifact gate that exists to spare a
   * consumer this throw refuses exactly what would reach it (#1353).
   */
  function validateClipDuration(duration: number): void {
    const fault: IAutoMovieClipShapeFault | null = clipDurationFault(duration);
    if (fault !== null) throw new Error(`sampleClip clip ${fault.message}`);
  }

  /*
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

  interface IPreparedTracks {
    keys: string[];
    tracks: IPreparedTrack[];
    normalize: (t: number) => number;
  }

  interface IPreparedTrackClock {
    times: readonly number[];
    segmentAt: (time: number) => number;
  }

  interface IPreparedTrack {
    channel: IAutoMovieChannel;
    start: number;
    read: (time: number) => number[];
  }

  interface ISampleClipSequenceCandidate {
    clip: number;
    track: IPreparedTrack;
  }
}
