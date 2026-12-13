import type { IAutoMovieMotionHumanBodyFitTypes } from "@automovie/interface";

/** A vault stance and the two-point support on the way into it, when needed. */
export interface IVaultSolution {
  /** The pose as the trunk passes between the supporting palm and foot. */
  transfer?: IAutoMovieMotionHumanBodyFitTypes.IResult;
  /** The pose that establishes the next support or swing waypoint. */
  stance: IAutoMovieMotionHumanBodyFitTypes.IResult;
}
