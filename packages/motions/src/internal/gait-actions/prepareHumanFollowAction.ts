import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconPursuitParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { prepareHumanApproachAction } from "./prepareHumanApproachAction";
import { HUMAN_GAIT_FOLLOW } from "../../compose/locomotion/HUMAN_GAIT_FOLLOW";
import { withHumanGaitPreset } from "./withHumanGaitPreset";

/** Approach from behind while matching the moving target's pace. */
export function prepareHumanFollowAction(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconPursuitParams["follow"]
  >,
): IAutoMovieMotionHumanPrepared {
  return prepareHumanApproachAction(withHumanGaitPreset(context, HUMAN_GAIT_FOLLOW));
}
