import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { ILadderClose } from "./ILadderClose";

export interface ILadderCourse {
  phases: IAutoMovieMotionHumanPhases<string>;
  stances: readonly IAutoMovieMotionHumanBase.IHangStance<string>[];
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[];

  /** Each hand's grasps in order, one for each hold it takes. */
  closes: readonly ILadderClose[];
}
