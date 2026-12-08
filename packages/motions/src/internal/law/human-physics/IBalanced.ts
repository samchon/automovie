import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

/**
 * An action's params as the option reads them: the balance, when given.
 */
export interface IBalanced {
  /**
   * The balancing shift; none when absent.
   */
  balance?: IAutoMovieMotionHumanBalance;
}
