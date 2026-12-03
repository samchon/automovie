import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

/**
 * A force leaned into: a stated force applied at a frame (pushing a cart),
 * leaned into about the ankles.
 */
export interface IAutoMovieMotionHumanBalanceForce {
  /** The variant's tag. */
  type: "force";

  /** The force on the body, newtons, world. */
  newtons: IAutoMovieVector3;

  /** Where it acts. */
  at: IAutoMovieMotionFrameTarget;
}
