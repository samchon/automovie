import type { IAutoMovieMotionHumanBase } from "./IAutoMovieMotionHumanBase";

/** A body on any other base. */
export interface IAutoMovieMotionHumanBasePlain {
  /** The discriminator. */
  kind: Exclude<IAutoMovieMotionHumanBase.Kind, "seated">;
}
