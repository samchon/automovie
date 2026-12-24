import type { IAutoMovieMotionHumanGaze } from "../authoring/IAutoMovieMotionHumanGaze";
import type { IAutoMovieMotionHumanScene } from "./IAutoMovieMotionHumanScene";

/**
 * A look that keeps both feet planted and may recruit the trunk.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanScenePlantedLook
  extends IAutoMovieMotionHumanScene.ILookCommon {
  /** Discriminator. */
  type: "planted";

  /** Which segments may join; `auto` when absent. */
  recruit?: IAutoMovieMotionHumanGaze.Recruit;
}
