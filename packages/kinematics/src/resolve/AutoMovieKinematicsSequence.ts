import { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import type { IAutoMovieClip } from "@automovie/interface";

import { prepareEffectSample as effect } from "../internal/effect-runtime/prepareEffectSample";
import { prepareProjectClipSequence as project } from "../internal/keyframes/clip-playback/prepareProjectClipSequence";
import { prepareSamplePose as pose } from "../internal/keyframes/motion-sampling/prepareSamplePose";
import { prepareSampleRoot as root } from "../internal/keyframes/motion-sampling/prepareSampleRoot";
import { admitSceneOperation } from "../internal/scene-graph/resolve/admitSceneOperation";

type ISampleClipOwner = AutoMovieGeometryKeyframesOperations.ISampleClip;
type ISampleClipSequenceOwner = AutoMovieGeometryKeyframesOperations.ISampleClipSequence;
const prepareSampleClipImplementation = AutoMovieGeometryKeyframesOperations.prepareSampleClip;
const prepareSampleClipSequenceImplementation = AutoMovieGeometryKeyframesOperations.prepareSampleClipSequence;

/** Public operations for Auto Movie Engine Sequence. */
export namespace AutoMovieKinematicsSequence {
  /** Bind the selected channels and samples of admitted shot records. */
  export const prepareEffectSample = effect;
  export const prepareProjectClipSequence = admitSceneOperation(project);
  export const prepareSamplePose = admitSceneOperation(pose);
  export const prepareSampleRoot = admitSceneOperation(root);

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
