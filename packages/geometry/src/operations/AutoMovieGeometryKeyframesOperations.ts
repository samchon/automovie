import { ClipPlaybackInputError as internalClipPlaybackInputError } from "../internal/keyframes/clip-playback/ClipPlaybackInputError";
import type { IClipSequenceCandidate as internalIClipSequenceCandidate } from "../internal/keyframes/clip-playback/IClipSequenceCandidate";
import type { IPreparedClipSequence as internalIPreparedClipSequence } from "../internal/keyframes/clip-playback/IPreparedClipSequence";
import type { IPreparedTrack as internalIPreparedTrack } from "../internal/keyframes/clip-playback/IPreparedTrack";
import type { IPreparedTracks as internalIPreparedTracks } from "../internal/keyframes/clip-playback/IPreparedTracks";
import type { ISampleClip as internalISampleClip } from "../internal/keyframes/clip-playback/ISampleClip";
import type { ISampleClipSequence as internalISampleClipSequence } from "../internal/keyframes/clip-playback/ISampleClipSequence";
import { prepareClipSequence as internalPrepareClipSequence } from "../internal/keyframes/clip-playback/prepareClipSequence";
import { prepareSampleClip as internalPrepareSampleClip } from "../internal/keyframes/clip-playback/prepareSampleClip";
import { prepareSampleClipSequence as internalPrepareSampleClipSequence } from "../internal/keyframes/clip-playback/prepareSampleClipSequence";
import { prepareTracks as internalPrepareTracks } from "../internal/keyframes/clip-playback/prepareTracks";
import { prepareLerp as internalPrepareLerp } from "../internal/keyframes/envelopes/prepareLerp";
import { prepareEase as internalPrepareEase } from "../internal/keyframes/motion-sampling/prepareEase";
import { prepareNativePlaybackTime as internalPrepareNativePlaybackTime } from "../internal/keyframes/motion-sampling/prepareNativePlaybackTime";
import { preparePlaybackTime as internalPreparePlaybackTime } from "../internal/keyframes/motion-sampling/preparePlaybackTime";
import { prepareNormalizeClipTime as internalPrepareNormalizeClipTime } from "../internal/keyframes/normalizeClipTime/prepareNormalizeClipTime";

/** Shared keyframes operations. */
export namespace AutoMovieGeometryKeyframesOperations {
  export const ClipPlaybackInputError = internalClipPlaybackInputError;
  export type IClipSequenceCandidate = internalIClipSequenceCandidate;
  export type IPreparedClipSequence = internalIPreparedClipSequence;
  export type IPreparedTrack = internalIPreparedTrack;
  export type IPreparedTracks = internalIPreparedTracks;
  export type ISampleClip = internalISampleClip;
  export type ISampleClipSequence = internalISampleClipSequence;
  export const prepareClipSequence = internalPrepareClipSequence;
  export const prepareEase = internalPrepareEase;
  export const prepareLerp = internalPrepareLerp;
  export const prepareNativePlaybackTime = internalPrepareNativePlaybackTime;
  export const prepareNormalizeClipTime = internalPrepareNormalizeClipTime;
  export const preparePlaybackTime = internalPreparePlaybackTime;
  export const prepareSampleClip = internalPrepareSampleClip;
  export const prepareSampleClipSequence = internalPrepareSampleClipSequence;
  export const prepareTracks = internalPrepareTracks;
}
