import type {
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

/** The goal that sets a gripped prop down, and the default it read. */
export interface ILaid {
  goal: IAutoMovieMotionHumanEffectorGoal;
  use: IAutoMovieMotionHumanDefault.IUse;
}
