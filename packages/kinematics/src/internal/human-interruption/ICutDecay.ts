import type { IAutoMovieMotionHumanInterruptRow } from "@automovie/interface";

/** How the motion of an interrupted action goes over into the one that enters at its cut. */
export interface ICutDecay {
  /**
   * How long what is left of it dies away, positive. Null where it does not die
   * away: the rest of the interrupted movement goes on beneath the next one.
   */
  readonly seconds: number | null;
  /** What a decay leaves alone, by either rule of the cut. */
  readonly keep: readonly NonNullable<IAutoMovieMotionHumanInterruptRow["keep"]>[number][];
}
