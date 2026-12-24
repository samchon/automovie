import type { IAutoMovieVideoSoundTrack } from "@automovie/interface";

/** The files an encode reads, whose length and rate are the film's own. */
export interface IAutoMovieHostDeliveryReferencePlan {
  /** The drawn pictures: an image file, or an FFmpeg pattern of numbered ones. */
  picture: string;

  /** The sound tracks of the encoding plan, in its order; empty for a silent film. */
  audio: readonly IAutoMovieVideoSoundTrack[];

  /**
   * The rate and the number of channels the encoder converted every sound track
   * to. Omit it to measure each in its own format.
   */
  soundFormat?: {
    readonly sampleRate: number;
    readonly channels: number;
  };
}
