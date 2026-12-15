import type { IAutoMovieMotionHumanGaze } from "../authoring/IAutoMovieMotionHumanGaze";
import type { IAutoMovieMotionHumanScene } from "./IAutoMovieMotionHumanScene";

/** A look that keeps both feet planted and may recruit the trunk. */
export interface IAutoMovieMotionHumanScenePlantedLook
  extends IAutoMovieMotionHumanScene.ILookCommon {
  /** Discriminator. */
  type: "planted";

  /** Which segments may join; `auto` when absent. */
  recruit?: IAutoMovieMotionHumanGaze.Recruit;
}
