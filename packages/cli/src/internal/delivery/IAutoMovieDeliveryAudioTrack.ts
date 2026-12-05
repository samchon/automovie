import type { IAutoMovieDeliveryAudioTrackRead } from "./IAutoMovieDeliveryAudioTrackRead";
import type { IAutoMovieDeliveryAudioTrackUncovered } from "./IAutoMovieDeliveryAudioTrackUncovered";

/**
 * The presented span of one MP4 audio track in its own media clock, or why the
 * container does not establish it.
 */
export type IAutoMovieDeliveryAudioTrack =
  | IAutoMovieDeliveryAudioTrackRead
  | IAutoMovieDeliveryAudioTrackUncovered;
