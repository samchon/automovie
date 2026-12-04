import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";
import { MOTION_MANNER_PRESETS } from "../../compose/internal/MOTION_MANNER_PRESETS";
import { prepareHumanGaitMood } from "./prepareHumanGaitMood";
import { prepareHumanGaitStyled } from "./prepareHumanGaitStyled";
import { HUMAN_GAIT_MOODS } from "./HUMAN_GAIT_MOODS";

/*
 * A proud walk: upright, the arms swung freely.
 */
export const humanGaitProud: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGait.IParams> =
  prepareHumanGaitStyled(
    "proud",
    (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.IParams>,
    ): IAutoMovieMotionHumanWalkGait =>
      prepareHumanGaitMood(
        MOTION_MANNER_PRESETS.proud,
        HUMAN_GAIT_MOODS.proud,
        context,
      ),
  );
