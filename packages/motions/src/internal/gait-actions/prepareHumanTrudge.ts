import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import type {
  AutoMovieMotionHumanGait,
} from "../../locomotion/AutoMovieMotionHumanGait";
import { prepareHumanWalkAction } from "./prepareHumanWalkAction";
import { HUMAN_GAIT_TRUDGE } from "../../compose/locomotion/HUMAN_GAIT_TRUDGE";
import { withHumanGaitPreset } from "./withHumanGaitPreset";

/** Prepare the slow, short stride and restricted swing of a trudge. */
export function prepareHumanTrudge(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanGait.IStrideRow>,
): IAutoMovieMotionHumanPrepared {
  return prepareHumanWalkAction(withHumanGaitPreset(context, HUMAN_GAIT_TRUDGE));
}
