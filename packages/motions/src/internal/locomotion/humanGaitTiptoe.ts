import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";
import { prepareHumanGaitSneaking } from "./prepareHumanGaitSneaking";
import { prepareHumanGaitStyled } from "./prepareHumanGaitStyled";
import { HUMAN_GAIT_TIPTOE } from "./HUMAN_GAIT_TIPTOE";

/**
 * A tiptoe: the sneak's slow short steps on the balls of the feet, the heels
 * never set down.
 */
export const humanGaitTiptoe: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGait.IParams> =
  prepareHumanGaitStyled("tiptoe", (): IAutoMovieMotionHumanWalkGait =>
    prepareHumanGaitSneaking({ heels: HUMAN_GAIT_TIPTOE }),
  );
