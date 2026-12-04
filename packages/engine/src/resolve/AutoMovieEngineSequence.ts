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
    return prepareSampleClipImplementation(clip);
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
    return prepareSampleClipSequenceImplementation(clips);
  }
}
