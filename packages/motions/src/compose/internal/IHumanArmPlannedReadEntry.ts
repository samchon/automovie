import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

export interface IHumanArmPlannedReadEntry {
  /* The instant's second. */
  seconds: number;
  posture: IAutoMovieMotionHumanPosture;
  pose: IAutoMoviePose;

  /* Each planned arm's goal there as the plan perceives it, in the carries' order. */
  goals: readonly IAutoMovieHumanLimbGoal[];
}
