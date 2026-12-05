import { IAutoMovieClip, type IAutoMovieSampledChannel } from "@automovie/interface";
import {
  prepareSampleClip as prepareSampleClipImplementation,
  prepareSampleClipSequence as prepareSampleClipSequenceImplementation,
} from "../internal/keyframes/prepareClipSequence";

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
     * Each channel's winning record at a shot time.
     *
     * `undefined` marks a channel before its first track.
     */
    sample: (t: number) => (IAutoMovieSampledChannel | undefined)[];
  }

  /**
   * Prepare every admitted track on the native playback clock.
   *
   * STEP changes at exact keys. LINEAR slerps declared rotations. Cubic Hermite
   * scales tangents by segment duration and normalizes rotations. Endpoints
   * outside the keys copy authored values.
   *
   * Negative times clamp to zero, or wrap for a looping clip. Malformed
   * durations or tracks and duplicate channel keys throw here.
   */
  export function prepareSampleClip(clip: IAutoMovieClip): ISampleClip {
    return prepareSampleClipImplementation(clip);
  }

  /**
   * Prepare each channel's latest started track, ties broken by clip order.
   *
   * The track is selected by shot time before its clip clock is folded.
   */
  export function prepareSampleClipSequence(
    clips: readonly IAutoMovieClip[],
  ): ISampleClipSequence {
    return prepareSampleClipSequenceImplementation(clips);
  }
}
