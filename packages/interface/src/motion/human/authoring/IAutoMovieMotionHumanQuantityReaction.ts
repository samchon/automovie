import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/** The seconds a performer takes to answer a stimulus they wait for. */
export interface IAutoMovieMotionHumanQuantityReaction
  extends IAutoMovieMotionHumanVariation.IReaction {
  /** The variant's tag. */
  type: "latency";
}
