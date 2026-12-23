/**
 * A recording that an event plays from its start, at its own pace.
 *
 * An event whose recording was not adopted is reported and has the sound that it
 * would have without a source.
 */
export interface IAutoMovieEventSoundRecording {
  /** Discriminator. */
  readonly type: "recording";

  /** Path of the audio asset, as a cue names it. */
  readonly asset: string;

  /**
   * Linear gain of the recording at the event's reference distance.
   *
   * @minimum 0
   * @default 1
   */
  readonly gain?: number;
}
