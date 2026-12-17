/** One decoded frame with native and printed presentation clocks. */
export interface IDeliveryVideoFrame {
  /**
   * Decoder frame index.
   *
   * @minimum 0
   */
  index: number;
  pts: number;
  ptsTime: string;
  /**
   * Frame duration in native ticks.
   *
   * @minimum 1
   */
  duration: number;
}
