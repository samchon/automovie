/*
 * The presented span of one MP4 audio track in its own media clock, or why the
 * container does not establish it.
 */
export type IAutoMovieDeliveryAudioTrack =
  | IAutoMovieDeliveryAudioTrack.IRead
  | IAutoMovieDeliveryAudioTrack.IUncovered;

/** Named shapes of `IAutoMovieDeliveryAudioTrack`. */
export namespace IAutoMovieDeliveryAudioTrack {
  /** The success variant of `IAutoMovieDeliveryAudioTrack`. */
  export interface IRead {
    /*
     * The container establishes the presented span.
     */
    success: true;
    /*
     * Media ticks per second, which for audio is the sample rate.
     */
    timescale: number;
    /*
     * Presented media ticks after the edit list and sample table are applied.
     */
    duration: number;
  }

  /** The failure variant of `IAutoMovieDeliveryAudioTrack`. */
  export interface IUncovered {
    /*
     * The container does not establish the presented span.
     */
    success: false;
    /*
     * What was missing, unsupported or unreadable.
     */
    reason: string;
  }
}
