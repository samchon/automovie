import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

export interface ILadderCourse {
  phases: IAutoMovieMotionHumanPhases<string>;
  stances: readonly IAutoMovieMotionHumanBase.IHangStance<string>[];
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[];
}
