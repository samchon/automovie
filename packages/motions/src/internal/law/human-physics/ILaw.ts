import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

/**
 * An action's law as the option reads it.
 */
export interface ILaw {
  /**
   * Whether the law's content is a staged physical outcome
   * (`IAutoMovieMotionHumanActionLaw.physical`).
   */
  physical?: boolean;

  /**
   * The law's recommended shift, every field set
   * (`IAutoMovieMotionHumanActionLaw.balance`); none when absent.
   */
  balance?: IAutoMovieMotionHumanBalance;
}
