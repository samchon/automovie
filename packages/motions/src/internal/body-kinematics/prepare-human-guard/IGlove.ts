import type {
  IAutoMovieVector3,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";

/** An arm's goal from its knuckles' place and its elbow's hint. */
export type IGlove = (
  at: IAutoMovieVector3,
  elbow: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal;
