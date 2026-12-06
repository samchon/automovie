import type { IAutoMovieMotionHumanEnsemble } from "@automovie/interface";

/**
 * What a member's desire reads of its ensemble: the seed and the id.
 */
export interface IDesiredEnsemble {
  /**
   * The ensemble's seed and id.
   */
  input: Pick<IAutoMovieMotionHumanEnsemble.IInput, "seed" | "id">;
}
