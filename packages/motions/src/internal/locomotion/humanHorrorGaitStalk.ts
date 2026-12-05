import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";
import { prepareHumanGaitStyled } from "./prepareHumanGaitStyled";
import { prepareHumanHorrorGaitGait } from "./prepareHumanHorrorGaitGait";
import { HUMAN_HORROR_GAIT_STALK } from "./HUMAN_HORROR_GAIT_STALK";

/**
 * A stalk: a hunched creep on deeply bent knees.
 */
export const humanHorrorGaitStalk: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGait.IParams> =
  prepareHumanGaitStyled("stalk", (): IAutoMovieMotionHumanWalkGait =>
    prepareHumanHorrorGaitGait(HUMAN_HORROR_GAIT_STALK),
  );
