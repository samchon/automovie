import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { preparePaceHumanMotion } from "../../action-placement/preparePaceHumanMotion";

/**
 * Pace the moving phases once per placement attempt. The driver already
 * owns the replans when it supplies a handover. A standalone preparation
 * uses the same driver and the same speed refusals.
 */
export function compilePacedHumanPhases<P extends object, Motion, Fallback>(
  prepare: (
    entered: IAutoMovieMotionHumanActionContext<P>,
    scale: (seconds: number) => number,
  ) => IAutoMovieResult<Motion, IAutoMovieMotionError, Fallback>,
): (context: IAutoMovieMotionHumanActionContext<P>) => IAutoMovieResult<Motion, IAutoMovieMotionError, Fallback | null> {
  function attempt(
    entered: IAutoMovieMotionHumanActionContext<P>,
  ): IAutoMovieResult<Motion, IAutoMovieMotionError, Fallback> {
    const tempo: number = entered.tempo ?? 1;
    return prepare(entered, (seconds: number): number => seconds * tempo);
  }
  const drive = preparePaceHumanMotion<Motion, Fallback, P>(attempt);
  return (context) => context.handover === undefined
    ? drive(context).motion
    : attempt(context);
}
