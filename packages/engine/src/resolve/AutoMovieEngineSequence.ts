import {
  IAutoMovieClip,
  IAutoMovieTrack,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import type {
  IAutoMovieSampledChannel,
  IAutoMovieClipShapeFault,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { prepareNormalizeClipTime } from "../math/internal/normalizeClipTime";
import { AutoMovieEngineResolve } from "./AutoMovieEngineResolve";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { slerpChannelValues } from "./internal/slerpChannelValues";
import { lerpChannelValues } from "./internal/lerpChannelValues";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { clipDurationFault } from "../validation/internal/clipDurationFault";
import { AutoMovieEngineMotionValidation } from "../validation/AutoMovieEngineMotionValidation";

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
   * Prepare the sampling of every admitted track at clip-local time, clamped
   * or duration-wrapped. STEP changes at exact keys, LINEAR uses quaternion
   * slerp where declared, and cubic Hermite scales tangents by segment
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
        return clip.tracks.map(
          (track: IAutoMovieTrack, place: number): IAutoMovieSampledChannel => ({
            channel: track.channel,
            value: tracks.reads[place]!(time),
          }),
        );
      },
    };
  }

  /**
   * Prepare the selection of each channel's latest first key that has started
   * at finite shot time, breaking equal starts by later clip order. All clips
   * are validated at preparation, but future tracks acquire no authority. The
   * winning sampled record of each channel is read by its place among `keys`.
   */
  export function prepareSampleClipSequence(
    clips: readonly IAutoMovieClip[],
  ): ISampleClipSequence {
    const prepared: IPreparedTracks[] = clips.map(prepareTracks);
    const keys: string[] = [];
    const candidates: ISampleClipSequenceCandidate[][] = [];
    clips.forEach((clip: IAutoMovieClip, clipPlace: number): void => {
      clip.tracks.forEach((track: IAutoMovieTrack, trackPlace: number): void => {
        const key: string = prepared[clipPlace]!.keys[trackPlace]!;
        let place: number = keys.indexOf(key);
        if (place < 0) {
          place = keys.push(key) - 1;
          candidates.push([]);
        }
        candidates[place]!.push({
          clip: clipPlace,
          track: trackPlace,
          start: track.times[0]!,
        });
      });
    });
    return {
      keys,
      sample: (t: number): (IAutoMovieSampledChannel | undefined)[] =>
        candidates.map(
          (
            list: ISampleClipSequenceCandidate[],
          ): IAutoMovieSampledChannel | undefined => {
            let winner: ISampleClipSequenceCandidate | undefined;
            for (const candidate of list) {
              if (candidate.start > t) continue;
              if (winner === undefined || candidate.start >= winner.start)
                winner = candidate;
            }
            if (winner === undefined) return undefined;
            const source: IPreparedTracks = prepared[winner.clip]!;
            return {
              channel: clips[winner.clip]!.tracks[winner.track]!.channel,
              value: source.reads[winner.track]!(source.normalize(t)),
            };
          },
        ),
    };
  }

  /*
   * Validate a clip once and prepare each of its tracks.
   */
  function prepareTracks(clip: IAutoMovieClip): IPreparedTracks {
    validateClipDuration(clip.duration);
    const keys: string[] = [];
    const reads: ((time: number) => number[])[] = clip.tracks.map(
      (track: IAutoMovieTrack): ((time: number) => number[]) => {
        const key: string = AutoMovieEngineResolve.channelKey(track.channel);
        if (keys.includes(key))
          throw new Error(`duplicate track channel "${key}"`);
        keys.push(key);
        return prepareTrack(track, key, clip.duration);
      },
    );
    return {
      keys,
      reads,
      normalize: prepareNormalizeClipTime(clip.duration, clip.loop),
    };
  }

  /*
   * Prepare one track's sampling at an already-normalized `time`. Splits on
   * interpolation mode: `step` holds the left key, `linear` lerps (slerp for
   * rotations), and `cubicspline` evaluates the glTF cubic Hermite spline from
   * the keyframes' tangents.
   */
  function prepareTrack(
    track: IAutoMovieTrack,
    key: string,
    duration: number,
  ): (time: number) => number[] {
    const { times, values, interpolation, channel }: IAutoMovieTrack = track;
    validateTrackShape(track, key, duration);

    const cubic: boolean = interpolation === "cubicspline";
    // Stored stride per keyframe; cubicspline stores in-tangent/value/out-tangent.
    const stride: number = values.length / times.length;
    const width: number = cubic ? stride / 3 : stride;
    const rotation: boolean = AutoMovieEngineResolve.channelIsRotation(channel);
    // Strictly increasing times (validateTrackShape) let the binary search land on
    // the straddling segment; its tie rule matches the old linear scan exactly.
    const segmentAt: (time: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        times.length,
        (i: number): number => times[i]!,
        "previous",
      );

    // For cubicspline the value sits between the two tangents, offset by `width`.
    function valueAt(i: number): number[] {
      const base: number = i * stride + (cubic ? width : 0);
      return values.slice(base, base + width);
    }

    return (time: number): number[] => {
      if (time <= times[0]!) return valueAt(0);
      const lastIdx: number = times.length - 1;
      if (time >= times[lastIdx]!) return valueAt(lastIdx);

      const lo: number = segmentAt(time);
      const hi: number = lo + 1;
      const span: number = times[hi]! - times[lo]!;
      const localT: number = (time - times[lo]!) / span;

      // glTF STEP holds v_k for t_k <= t < t_{k+1}: an EXACT hit on the right key
      // (the bisect tie resolves it into the segment ENDING there, localT = 1)
      // belongs to the segment STARTING at that key (#1054). The fixed sampling
      // clock lands exactly on frame-aligned keys, so without this every step
      // change played one sample late, and asymmetrically to `ease("step", 1)`.
      if (interpolation === "step")
        return localT >= 1 ? valueAt(hi) : valueAt(lo);
      if (cubic)
        return cubicHermite(track, lo, hi, span, localT, width, stride);
      return rotation
        ? slerpChannelValues(valueAt(lo), valueAt(hi), localT)
        : lerpChannelValues(valueAt(lo), valueAt(hi), localT);
    };
  }

  /*
   * GlTF cubic-spline (Hermite) evaluation between keyframes `lo` and `hi`. Each
   * keyframe stores `[inTangent, value, outTangent]`; the spline uses `lo`'s
   * out-tangent and `hi`'s in-tangent, scaled by the segment's `span`. Rotation
   * results are renormalized (interpolated quaternions drift off the unit
   * sphere).
   */
  function cubicHermite(
    track: IAutoMovieTrack,
    lo: number,
    hi: number,
    span: number,
    t: number,
    width: number,
    stride: number,
  ): number[] {
    const { values, channel }: IAutoMovieTrack = track;
    const out: number[] = new Array<number>(width);
    for (let c: number = 0; c < width; ++c) {
      const vLo: number = values[lo * stride + width + c]!;
      const bLo: number = values[lo * stride + 2 * width + c]!;
      const vHi: number = values[hi * stride + width + c]!;
      const aHi: number = values[hi * stride + c]!;
      out[c] = AutoMovieEngineMath.prepareCubicHermiteValue(
        vLo,
        bLo,
        vHi,
        aHi,
        span,
      )(t);
    }
    return AutoMovieEngineResolve.channelIsRotation(channel) ? normalizeQuatArray(out) : out;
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
    reads: ((time: number) => number[])[];
    normalize: (t: number) => number;
  }

  interface ISampleClipSequenceCandidate {
    clip: number;
    track: number;
    start: number;
  }
}
