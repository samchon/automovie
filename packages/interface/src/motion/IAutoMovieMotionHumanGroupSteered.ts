import type { IAutoMovieMotionHumanFormationTrajectory } from "./IAutoMovieMotionHumanFormationTrajectory";

/** A steered crowd (`AutoMovieMotionHumanGroup.crowd`). */
export interface IAutoMovieMotionHumanGroupSteered {
  /** Steered. */
  success: true;

  /** Each member's moving frame, by member index, for its station or travel. */
  frames: readonly IAutoMovieMotionHumanFormationTrajectory[];

  /** Each member's arrival, film seconds; null when it has not arrived. */
  arrivals: readonly (number | null)[];
}
