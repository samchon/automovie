import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieValidation,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { recordHumanRefusal } from "./recordHumanRefusal";

/** Read an authored measurement while preserving located motion findings. */
export function readHumanValidation<T>(
  context: Pick<IAutoMovieMotionHumanActionContext, "offset" | "subject">,
  read: () => T,
  time: number = 0,
): IAutoMovieValidation<T, IAutoMovieMotionError> {
  try {
    return { success: true, data: read() };
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const diagnostics: IAutoMovieMotionError[] = [];
    recordHumanRefusal(
      { diagnostics },
      error.locate({ performer: context.subject, act: "", instance: 0 }),
      context.offset + time,
    );
    return { success: false, errors: diagnostics };
  }
}
