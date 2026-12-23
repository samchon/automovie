/** The rate and the number of channels of a sound stream. */
export interface IDeliverySoundFormat {
  /** Samples of one channel per second. */
  readonly sampleRate: number;

  /** Channels, in FFmpeg's default layout for their number. */
  readonly channels: number;
}
