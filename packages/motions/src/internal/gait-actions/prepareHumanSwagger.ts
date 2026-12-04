import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import type {
  AutoMovieMotionHumanGait,
} from "../../locomotion/AutoMovieMotionHumanGait";
import { prepareHumanWalkAction } from "./prepareHumanWalkAction";
import { HUMAN_GAIT_SWAGGER } from "../../compose/locomotion/HUMAN_GAIT_SWAGGER";
import { withHumanGaitPreset } from "./withHumanGaitPreset";

/** Prepare the normal walking row with wider carriage and arm swings. */
export function prepareHumanSwagger(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanGait.ICarriageRow>,
): IAutoMovieMotionHumanPrepared {
  return prepareHumanWalkAction(withHumanGaitPreset(context, HUMAN_GAIT_SWAGGER));
}
