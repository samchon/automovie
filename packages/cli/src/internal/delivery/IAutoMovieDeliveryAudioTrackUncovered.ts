/** The failure variant of `IAutoMovieDeliveryAudioTrack`. */
export interface IAutoMovieDeliveryAudioTrackUncovered {
  /**
   * The container does not establish the presented span.
   */
  success: false;
  /**
   * What was missing, unsupported or unreadable.
   */
  reason: string;
}
