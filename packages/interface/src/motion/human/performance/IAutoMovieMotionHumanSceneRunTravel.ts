import type { IAutoMovieMotionHumanRun } from "../templates/locomotion/IAutoMovieMotionHumanRun";

/** A run carrying a glance. */
export interface IAutoMovieMotionHumanSceneRunTravel {
  /** Discriminator. */
  kind: "run";

  /** The run. */
  params: IAutoMovieMotionHumanRun.IParams;
}
