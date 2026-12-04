import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconPursuitParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { prepareHumanApproachAction } from "./prepareHumanApproachAction";
import { HUMAN_GAIT_ESCORT } from "../../compose/locomotion/HUMAN_GAIT_ESCORT";
import { withHumanGaitPreset } from "./withHumanGaitPreset";

/** Approach the person's left side and match their pace. */
export function prepareHumanEscortAction(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconPursuitParams["escort"]
  >,
): IAutoMovieMotionHumanPrepared {
  return prepareHumanApproachAction(withHumanGaitPreset(context, HUMAN_GAIT_ESCORT));
}
