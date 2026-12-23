import type { IAutoMovieMotionHumanRun } from "../templates/locomotion/IAutoMovieMotionHumanRun";

/**
 * A run carrying a glance.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanSceneRunTravel {
  /** Discriminator. */
  kind: "run";

  /** The run. */
  params: IAutoMovieMotionHumanRun.IParams;
}
