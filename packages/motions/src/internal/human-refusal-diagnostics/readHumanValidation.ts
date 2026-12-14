import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { span } from "../action-placement/span";
import { HUMAN_ARM_PREPARATION_ABORT } from "../arm-pose-planning/HUMAN_ARM_PREPARATION_ABORT";
import { isHumanMotionAbort } from "./isHumanMotionAbort";
import { recordHumanRefusal } from "./recordHumanRefusal";

/** Read an authored measurement while preserving located motion findings. */
export function readHumanValidation<T>(
  context: Pick<IAutoMovieMotionHumanActionContext, "offset" | "subject" | "handover"> | undefined,
  read: () => T,
  time: number = 0,
): IAutoMovieResult<T, IAutoMovieMotionError, null> {
  try {
    return { success: true, value: read() };
  } catch (error) {
    if (!isHumanMotionAbort(error) || error.structural) throw error;
    const handover = context?.handover;
    if (handover !== undefined && HUMAN_ARM_PREPARATION_ABORT in handover &&
        span(error) !== undefined) throw error;
    const diagnostics: IAutoMovieMotionError[] = [];
    recordHumanRefusal(
      { diagnostics },
      context === undefined
        ? error
        : error.locate({ performer: context.subject, act: "", instance: 0 }),
      context === undefined ? undefined : context.offset + time,
    );
    return { success: false, value: null, errors: diagnostics };
  }
}
