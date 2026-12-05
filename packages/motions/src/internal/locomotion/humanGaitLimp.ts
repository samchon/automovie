import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";
import { prepareHumanGaitLimping } from "./prepareHumanGaitLimping";
import { prepareHumanGaitStyled } from "./prepareHumanGaitStyled";

/**
 * A limp: an antalgic gait, the spared leg stood on briefly.
 */
export const humanGaitLimp: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGait.ILimp> =
  prepareHumanGaitStyled(
    "limp",
    (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.ILimp>,
    ): IAutoMovieMotionHumanWalkGait => prepareHumanGaitLimping(context.params),
  );
