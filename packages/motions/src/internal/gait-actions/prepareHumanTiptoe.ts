import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { GAIT_YIELDS } from "../locomotion/GAIT_YIELDS";
import { walkCuts } from "../locomotion/walkCuts";
import { TIPTOE_GAIT } from "./TIPTOE_GAIT";
import { prepareTiptoe } from "./prepareTiptoe";

/** Prepare the slow stepping gait on its own planted-contact clock. */
export function prepareHumanTiptoe(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  return prepareTiptoe(
    context,
    { gait: TIPTOE_GAIT },
    { interrupts: walkCuts, yields: GAIT_YIELDS },
  );
}
