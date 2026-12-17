import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The turn available to a limb fit, in the limb's rest frame. */
export interface IHumanContactFreedomTurnAxis extends IAutoMovieMotionContactFreedom.ITurn {
  /** The unit axis the fit turns about. */
  axis: IAutoMovieVector3;

  /** The preferred starting turn, degrees; 0 when absent. */
  start?: number;
}
