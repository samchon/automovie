import type { IAutoMovieMotionHumanPutDown } from "./IAutoMovieMotionHumanPutDown";

/** Set the held prop into a receptacle's socket. */
export interface IAutoMovieMotionHumanSceneReceptacleDeposit {
  /** Discriminator. */
  type: "receptacle";

  /** The receptacle and its socket. */
  onto: IAutoMovieMotionHumanPutDown.IParamsOnto;
}
