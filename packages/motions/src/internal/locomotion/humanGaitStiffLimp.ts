import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";
import { prepareHumanGaitLimping } from "./prepareHumanGaitLimping";
import { prepareHumanGaitStyled } from "./prepareHumanGaitStyled";

/**
 * A stiff-knee limp: the spared leg also swings straight, barely clearing the
 * floor.
 */
export const humanGaitStiffLimp: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGait.ILimp> =
  prepareHumanGaitStyled(
    "stiffLimp",
    (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.ILimp>,
    ): IAutoMovieMotionHumanWalkGait => ({
      ...prepareHumanGaitLimping(context.params),
      stiff: context.params.side ?? "right",
    }),
  );
