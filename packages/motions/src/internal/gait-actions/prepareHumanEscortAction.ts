import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconPursuitParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { HUMAN_GAIT_ESCORT } from "../locomotion/HUMAN_GAIT_ESCORT";
import { prepareHumanApproachAction } from "./prepareHumanApproachAction";
import { withHumanGaitPreset } from "./withHumanGaitPreset";

/** Approach the person's left side and match their pace. */
export function prepareHumanEscortAction(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconPursuitParams["escort"]
  >,
): IAutoMovieMotionHumanPrepared {
  return prepareHumanApproachAction(
    withHumanGaitPreset(context, HUMAN_GAIT_ESCORT),
  );
}
