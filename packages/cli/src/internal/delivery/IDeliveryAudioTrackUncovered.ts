/** The failure variant of `IDeliveryAudioTrack`. */
export interface IDeliveryAudioTrackUncovered {
  /**
   * The container does not establish the presented span.
   */
  success: false;
  /**
   * What was missing, unsupported or unreadable.
   */
  reason: string;
}
