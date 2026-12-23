import type { IAutoMovieMotionHumanScene } from "./IAutoMovieMotionHumanScene";

/**
 * A head-only glance that keeps the walk or run going on its route.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanSceneGlanceBack
  extends IAutoMovieMotionHumanScene.ILookCommon {
  /** Discriminator. */
  type: "glance";

  /** The travel that carries the body while the head turns. */
  travel: IAutoMovieMotionHumanScene.ITravel;
}
