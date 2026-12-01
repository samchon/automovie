import type { IAutoMovieMotionHumanScene } from "./IAutoMovieMotionHumanScene";

/** A head-only glance that keeps the walk or run going on its route. */
export interface IAutoMovieMotionHumanSceneGlanceBack
  extends IAutoMovieMotionHumanScene.ILookCommon {
  /** Discriminator. */
  type: "glance";

  /** The travel that carries the body while the head turns. */
  travel: IAutoMovieMotionHumanScene.ITravel;
}
