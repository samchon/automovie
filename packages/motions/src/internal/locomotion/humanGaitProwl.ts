import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";
import { prepareHumanGaitSneaking } from "./prepareHumanGaitSneaking";
import { prepareHumanGaitStyled } from "./prepareHumanGaitStyled";
import { HUMAN_GAIT_PROWL } from "./HUMAN_GAIT_PROWL";

/**
 * A prowl: the sneak on deeply bent knees.
 */
export const humanGaitProwl: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGait.IParams> =
  prepareHumanGaitStyled("prowl", (): IAutoMovieMotionHumanWalkGait =>
    prepareHumanGaitSneaking({ bob: { mean: -HUMAN_GAIT_PROWL, amplitude: 0 } }),
  );
