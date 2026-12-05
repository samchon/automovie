import type { IAutoMovieMotionHumanPosture, IAutoMovieHumanLimbGoal } from "@automovie/interface";

export type ArmGoal = (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieHumanLimbGoal;
