import type { IAutoMoviePose, IAutoMovieMotionHumanPosture, IAutoMovieHumanLimbGoal } from "@automovie/interface";

export type ReadBearingFootPlant = (
  t: number,
  pose: IAutoMoviePose,
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieHumanLimbGoal | undefined;
