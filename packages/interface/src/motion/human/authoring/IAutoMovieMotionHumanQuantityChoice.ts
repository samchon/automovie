import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/** One of several weighted options, drawn once for each occurrence. */
export interface IAutoMovieMotionHumanQuantityChoice
  extends IAutoMovieMotionHumanVariation.IChoice {
  /** The variant's tag. */
  type: "choice";
}
