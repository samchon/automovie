/** The success variant of `IDeliveryAudioTrack`. */
export interface IDeliveryAudioTrackRead {
  /**
   * The container establishes the presented span.
   */
  success: true;
  /**
   * Media ticks per second, which for audio is the sample rate.
   */
  timescale: number;
  /**
   * Presented media ticks after the edit list and sample table are applied.
   */
  duration: number;
}
