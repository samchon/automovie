import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

export type ReadBearingFootPlant = (
  t: number,
  pose: IAutoMoviePose,
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieHumanLimbGoal | undefined;
