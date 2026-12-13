import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IFixedHumanPlan } from "./IFixedHumanPlan";

/** A final placement may pass its independent subplans to the same action. */
export interface IFixedHumanHandover extends IAutoMovieMotionHumanActionContext.IHandover {
  fixed?: {
    walk: IFixedHumanPlan<IAutoMovieResult<
      IAutoMovieMotionHumanStep.IPreparedWalk,
      IAutoMovieMotionError,
      IAutoMovieMotionHumanStep.IPreparedWalk | null
    >>;
    support: IFixedHumanPlan<IAutoMovieResult<
      IAutoMovieMotionHumanActionPlan,
      IAutoMovieMotionError,
      IAutoMovieMotionHumanActionPlan | null
    >>;
    mount: IFixedHumanPlan<IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null>>;
  } | undefined;
}
