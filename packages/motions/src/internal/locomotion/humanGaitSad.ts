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
 * A sad walk: slow, the arms barely swinging, the trunk slumped.
 */
export const humanGaitSad: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGait.IParams> =
  prepareHumanGaitStyled(
    "sad",
    (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.IParams>,
    ): IAutoMovieMotionHumanWalkGait =>
      prepareHumanGaitMood(MOTION_MANNER_PRESETS.sad, HUMAN_GAIT_MOODS.sad, context),
  );
