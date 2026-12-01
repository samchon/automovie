import type { IAutoMovieMotionHumanTargetGridExplicit } from "./IAutoMovieMotionHumanTargetGridExplicit";

export interface IAutoMovieMotionHumanTargetGridSavedExplicit extends Omit<
  IAutoMovieMotionHumanTargetGridExplicit,
  "type"
> {
  type?: never;
}
