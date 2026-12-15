import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** Temporary layer inputs for elbow-path recovery during segment settlement. */
export interface ICarryStage extends IAutoMovieMotionHumanComposed.IFits {
  carryPose?: IAutoMovieMotionHumanPosture;
  contactPose?: IAutoMovieMotionHumanPosture;
  prescribeCarry?: AutoMovieHumanLimb;
  prescribeContact?: AutoMovieHumanLimb;
}
