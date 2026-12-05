import type { IAutoMovieMotionHumanPlaying, IAutoMovieMotionHumanTurnOver } from "@automovie/interface";

/**
 * A chain the prepared turns are appended to.
 */
export interface IChain<Chain> {
  /**
   * Append a turn.
   */
  play(playing: IAutoMovieMotionHumanPlaying<IAutoMovieMotionHumanTurnOver>): Chain;
}
