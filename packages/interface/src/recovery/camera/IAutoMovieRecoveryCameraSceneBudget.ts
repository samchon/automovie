import type { IAutoMovieRecoveryCameraMapBudget } from "./IAutoMovieRecoveryCameraMapBudget";

/**
 * Limits for repeated camera registration. The inherited controls cover
 * observations and individual fitting stages. Growth itself has no limit of
 * its own: it ends when no view can be added or when the caller cancels.
 */
export interface IAutoMovieRecoveryCameraSceneBudget extends IAutoMovieRecoveryCameraMapBudget {
  /**
   * Maximum supplied source count. Without it, any number of views.
   *
   * @minimum 2
   * @multipleOf 1
   */
  maxViews?: number | undefined;

  /**
   * Maximum view pairs measured to find where a component starts, those with
   * most shared tracks first. Without it, all pairs with enough tracks.
   *
   * @minimum 1
   * @multipleOf 1
   */
  maxSeedPairs?: number | undefined;
}
