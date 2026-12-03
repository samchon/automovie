import type { IAutoMovieMotionHumanRun } from "./IAutoMovieMotionHumanRun";

/** A run carrying a glance. */
export interface IAutoMovieMotionHumanSceneRunTravel {
  /** Discriminator. */
  kind: "run";

  /** The run. */
  params: IAutoMovieMotionHumanRun.IParams;
}
