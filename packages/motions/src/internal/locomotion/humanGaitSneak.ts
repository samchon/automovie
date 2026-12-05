import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";
import { prepareHumanGaitSneaking } from "./prepareHumanGaitSneaking";
import { prepareHumanGaitStyled } from "./prepareHumanGaitStyled";
import { HUMAN_GAIT_SNEAK } from "./HUMAN_GAIT_SNEAK";

/**
 * A sneak: slow short steps on bent knees, the arms held still and close.
 */
export const humanGaitSneak: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGait.IParams> =
  prepareHumanGaitStyled("sneak", (): IAutoMovieMotionHumanWalkGait =>
    prepareHumanGaitSneaking({ bob: { mean: -HUMAN_GAIT_SNEAK.drop, amplitude: 0 } }),
  );
