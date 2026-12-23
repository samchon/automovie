import type { IAutoMovieMotionHumanWalkParams } from "../templates/locomotion/IAutoMovieMotionHumanWalkParams";

/**
 * A walk carrying a glance.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanSceneWalkTravel {
  /** Discriminator. */
  kind: "walk";

  /** The walk. */
  params: IAutoMovieMotionHumanWalkParams;
}
