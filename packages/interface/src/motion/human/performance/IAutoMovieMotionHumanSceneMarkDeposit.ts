import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/**
 * Set the held prop's origin on a world mark.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanSceneMarkDeposit {
  /** Discriminator. */
  type: "mark";

  /** The prop origin's mark, world metres. */
  to: IAutoMovieVector3;
}
