import type {
  IAutoMovieMotionHumanWalkSteps,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IPrepareWalkRootResult {
  root: (t: number, film?: number) => IAutoMovieVector3;
  amount: IAutoMovieMotionHumanWalkSteps.IPlan["amount"];
}
