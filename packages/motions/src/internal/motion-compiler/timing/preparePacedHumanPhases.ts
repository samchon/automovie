import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { compilePacedHumanPhases } from "./compilePacedHumanPhases";

/** Prepare one occurrence with the same driver as reusable timing plans. */
export function preparePacedHumanPhases<P extends object, Motion, Fallback>(
  context: IAutoMovieMotionHumanActionContext<P>,
  prepare: (
    entered: IAutoMovieMotionHumanActionContext<P>,
    scale: (seconds: number) => number,
  ) => IAutoMovieResult<Motion, IAutoMovieMotionError, Fallback>,
): IAutoMovieResult<Motion, IAutoMovieMotionError, Fallback | null> {
  return compilePacedHumanPhases(prepare)(context);
}
