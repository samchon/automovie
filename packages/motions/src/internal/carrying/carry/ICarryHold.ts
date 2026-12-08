import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/**
 * One loaded hand's hold.
 */
export interface ICarryHold {
  side: AutoMovieHumanSide;
  surface: IAutoMovieMotionHumanHand.Surface;
  target: IAutoMovieMotionFrameTarget;
  shape?: IAutoMovieMotionHumanHand.Shape;
  margin?: IAutoMovieMotionGoal.IMargin;
  tolerance?: IAutoMovieMotionGoal.ITolerance;
}
