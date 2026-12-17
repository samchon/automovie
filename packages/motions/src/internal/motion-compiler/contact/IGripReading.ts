import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/** A material candidate owns its wrist, elbow and opening reference. */
export interface IGripReading {
  goal: IAutoMovieHumanLimbGoal;
  fitted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded;
}
