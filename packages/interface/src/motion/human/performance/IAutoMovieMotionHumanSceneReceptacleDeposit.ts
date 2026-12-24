import type { IAutoMovieMotionHumanPutDown } from "../templates/interaction/IAutoMovieMotionHumanPutDown";

/**
 * Set the held prop into a receptacle's socket.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanSceneReceptacleDeposit {
  /** Discriminator. */
  type: "receptacle";

  /** The receptacle and its socket. */
  onto: IAutoMovieMotionHumanPutDown.IParamsOnto;
}
