import { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import type { IAutoMovieClip } from "@automovie/interface";

type ISampleClipOwner = AutoMovieGeometryKeyframesOperations.ISampleClip;
type ISampleClipSequenceOwner = AutoMovieGeometryKeyframesOperations.ISampleClipSequence;
const prepareSampleClipImplementation = AutoMovieGeometryKeyframesOperations.prepareSampleClip;
const prepareSampleClipSequenceImplementation = AutoMovieGeometryKeyframesOperations.prepareSampleClipSequence;

/** Samples of recorded clips and of their sequence at any second. */
export namespace AutoMovieKinematicsSequence {
  /** The prepared sampling of one clip, its channels by place. */
  export type ISampleClip = ISampleClipOwner;

  /** The prepared sampling of a clip sequence, its channels by place. */
  export type ISampleClipSequence = ISampleClipSequenceOwner;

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
