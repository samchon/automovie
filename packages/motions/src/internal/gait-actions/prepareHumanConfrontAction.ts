import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconPursuitParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { prepareHumanApproachAction } from "./prepareHumanApproachAction";
import { HUMAN_GAIT_CONFRONT } from "../../compose/locomotion/HUMAN_GAIT_CONFRONT";
import { withHumanGaitPreset } from "./withHumanGaitPreset";

/** Approach from the front and stop at the declared face-to-face gap. */
export function prepareHumanConfrontAction(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconPursuitParams["confront"]
  >,
): IAutoMovieMotionHumanPrepared {
  return prepareHumanApproachAction(withHumanGaitPreset(context, HUMAN_GAIT_CONFRONT));
}
