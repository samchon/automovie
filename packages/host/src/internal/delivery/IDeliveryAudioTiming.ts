/** An audio track's timing as established by the container. */
export interface IDeliveryAudioTiming {
  /**
   * Media ticks per second, which for audio is the sample rate.
   */
  readonly timescale: number;
  /**
   * Media ticks of presented sound after the edit list and sample table are
   * applied. A pause between edits has no samples and is not counted.
   */
  readonly duration: number;
}
