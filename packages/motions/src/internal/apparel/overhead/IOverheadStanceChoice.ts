
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IOverheadStance } from "./IOverheadStance";

/**
 * The chosen stance and the context as a stance.
 */
export interface IOverheadStanceChoice {
  /**
   * The context as the stance a candidate stands in.
   * Parameter stance: The stance.
   * Returns: The context on it.
   */
  on: (
    stance: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanActionContext<object>;

  /**
   * The dresser's chosen stance.
   */
  stance: IOverheadStance;
}
