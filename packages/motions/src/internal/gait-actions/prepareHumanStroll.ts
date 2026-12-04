import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import type {
  AutoMovieMotionHumanGait,
} from "../../locomotion/AutoMovieMotionHumanGait";
import { prepareHumanWalkAction } from "./prepareHumanWalkAction";
import { HUMAN_GAIT_STROLL } from "../../compose/locomotion/HUMAN_GAIT_STROLL";
import { withHumanGaitPreset } from "./withHumanGaitPreset";

/** Prepare the slower walking row with shorter steps and reduced arm swing. */
export function prepareHumanStroll(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanGait.IStrideRow>,
): IAutoMovieMotionHumanPrepared {
  return prepareHumanWalkAction(withHumanGaitPreset(context, HUMAN_GAIT_STROLL));
}
