import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";
import { prepareHumanGaitStyled } from "./prepareHumanGaitStyled";
import { prepareHumanHorrorGaitGait } from "./prepareHumanHorrorGaitGait";
import { HUMAN_HORROR_GAIT_LURCH } from "./HUMAN_HORROR_GAIT_LURCH";

/**
 * A lurch: one knee held stiff at a slow cadence, the arms held still.
 */
export const humanHorrorGaitLurch: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGait.ILimp> =
  prepareHumanGaitStyled(
    "lurch",
    (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.ILimp>,
    ): IAutoMovieMotionHumanWalkGait => ({
      ...prepareHumanHorrorGaitGait(HUMAN_HORROR_GAIT_LURCH),
      stiff: context.params.side ?? "right",
    }),
  );
