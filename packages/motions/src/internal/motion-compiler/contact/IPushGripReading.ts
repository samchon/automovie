import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/** A push course constructs the entire goal from its wrist, elbow and opening reference. */
export interface IPushGripReading {
  goal: IAutoMovieHumanLimbGoal;
  fitted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded;
}
