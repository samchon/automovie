import type { IAutoMovieClip } from "@automovie/interface";

import type { ISampleClip as ISampleClipOwner } from "../internal/keyframes/clip-playback/ISampleClip";
import type { ISampleClipSequence as ISampleClipSequenceOwner } from "../internal/keyframes/clip-playback/ISampleClipSequence";
import { prepareSampleClip as prepareSampleClipImplementation } from "../internal/keyframes/clip-playback/prepareSampleClip";
import { prepareSampleClipSequence as prepareSampleClipSequenceImplementation } from "../internal/keyframes/clip-playback/prepareSampleClipSequence";

/** Public operations for Auto Movie Engine Sequence. */
export namespace AutoMovieEngineSequence {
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
