import type {
  IAutoMovieSoundLayout,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The channels of a mix and what a sound sends to each of them. */
export interface ISoundStage {
  /** Channels of each sample frame. */
  readonly channels: number;

  /** The declared loudspeakers, or their number when no layout is declared. */
  readonly speakers: number | readonly IAutoMovieSoundLayout.ISpeaker[];

  /**
   * The gain of each channel for a sound without a place. The squares sum to
   * two, which is one in each channel of a stereo pair.
   */
  readonly everywhere: readonly number[];

  /**
   * Write the gain of each channel for a source that lies in a direction of the
   * listener's frame: x right, y up, z behind. The length of the direction, up
   * to one, is the share of the source that lies there, and the rest surrounds
   * the listener. The squares of the gains sum to one.
   */
  place(direction: IAutoMovieVector3, gains: Float64Array): void;
}
