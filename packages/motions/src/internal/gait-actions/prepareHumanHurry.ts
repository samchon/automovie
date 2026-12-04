import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import type {
  AutoMovieMotionHumanGait,
} from "../../locomotion/AutoMovieMotionHumanGait";
import { prepareHumanWalkAction } from "./prepareHumanWalkAction";
import { HUMAN_GAIT_HURRY } from "../../compose/locomotion/HUMAN_GAIT_HURRY";
import { withHumanGaitPreset } from "./withHumanGaitPreset";

/** Prepare the brisk walking row with longer steps and greater arm swing. */
export function prepareHumanHurry(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanGait.IStrideRow>,
): IAutoMovieMotionHumanPrepared {
  return prepareHumanWalkAction(withHumanGaitPreset(context, HUMAN_GAIT_HURRY));
}
