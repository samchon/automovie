import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRun,
  IAutoMovieResult,
} from "@automovie/interface";

import { GAIT_YIELDS } from "../locomotion/GAIT_YIELDS";
import { RUN_INTERRUPTS } from "../locomotion/RUN_INTERRUPTS";
import { prepareRun } from "./prepareRun";

/** Prepare running footfalls and the legal end and in-travel cuts. */
export function prepareHumanRunAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRun.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  return prepareRun(
    context,
    { gait: context.params.pace ?? "run" },
    { interrupts: RUN_INTERRUPTS, yields: GAIT_YIELDS },
  );
}
