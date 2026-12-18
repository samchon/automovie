import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { preparePaceHumanMotion } from "../../action-placement/preparePaceHumanMotion";
import { preserveHumanSettlement } from "../../part-composition/preserveHumanSettlement";

/**
 * Pace the moving phases once per placement attempt. The driver already
 * owns the replans when it supplies a handover. A standalone preparation
 * uses the same driver and the same speed refusals.
 */
export function preparePacedHumanPhases<P extends object, Motion, Fallback>(
  context: IAutoMovieMotionHumanActionContext<P>,
  prepare: (
    entered: IAutoMovieMotionHumanActionContext<P>,
    scale: (seconds: number) => number,
  ) => IAutoMovieResult<Motion, IAutoMovieMotionError, Fallback>,
): IAutoMovieResult<Motion, IAutoMovieMotionError, Fallback | null> {
  function attempt(
    entered: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieResult<Motion, IAutoMovieMotionError, Fallback> {
    const tempo: number = entered.tempo ?? 1;
    return prepare(
      preserveHumanSettlement(entered, { ...entered, params: context.params }),
      (seconds: number): number => seconds * tempo,
    );
  }
  return context.handover === undefined
    ? preparePaceHumanMotion(attempt)(context).motion
    : attempt(context);
}
