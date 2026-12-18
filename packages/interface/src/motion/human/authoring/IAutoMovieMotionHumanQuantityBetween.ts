import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/** A number drawn evenly between two bounds, once for each occurrence. */
export interface IAutoMovieMotionHumanQuantityBetween
  extends IAutoMovieMotionHumanVariation.IBetween {
  /** The variant's tag. */
  type: "between";
}
