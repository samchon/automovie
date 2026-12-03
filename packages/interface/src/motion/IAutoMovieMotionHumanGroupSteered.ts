import type { IAutoMovieMotionHumanCrowd } from "./IAutoMovieMotionHumanCrowd";

/** A steered crowd (`AutoMovieMotionHumanGroup.crowd`). */
export interface IAutoMovieMotionHumanGroupSteered {
  /** Steered. */
  success: true;

  /**
   * Each member's moving frame for its station or travel and its arrival, film
   * seconds, null when it has not arrived; by member index.
   */
  trajectories: readonly IAutoMovieMotionHumanCrowd.ITrajectory[];
}
