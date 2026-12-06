import type { IDeliveryAudioTrackRead } from "./IDeliveryAudioTrackRead";
import type { IDeliveryAudioTrackUncovered } from "./IDeliveryAudioTrackUncovered";

/**
 * The presented span of one MP4 audio track in its own media clock, or why the
 * container does not establish it.
 */
export type IDeliveryAudioTrack =
  | IDeliveryAudioTrackRead
  | IDeliveryAudioTrackUncovered;
