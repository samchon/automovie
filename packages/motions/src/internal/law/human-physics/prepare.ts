import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
} from "@automovie/interface";

import { shift as humanPhysicsShift } from "../human-physics-2/shift";
import type { IBalanced as IHumanPhysicsBalanced } from "./IBalanced";
import type { ILaw as IHumanPhysicsLaw } from "./ILaw";
import type { ITiming as IHumanPhysicsTiming } from "./ITiming";
import { prepareWindow } from "./prepareWindow";

/**
 * Resolve a requested window once for all evaluations of the placed plan. The
 * law's own events use its plan clock and other anchors use film seconds.
 */
export function prepare(
  params: IHumanPhysicsBalanced,
  law: IHumanPhysicsLaw,
  offset: number,
  timing: IHumanPhysicsTiming,
  resolve?: IAutoMovieMotionHumanActionContext.Instant,
  notice?: IAutoMovieMotionHumanActionContext["notice"],
): IAutoMovieMotionHumanBalance.Window {
  const request = humanPhysicsShift(params, law);
  const fitted = request.success ? prepareWindow(request.value, offset, timing, resolve) : request;
  if (notice !== undefined) {
    for (const warning of fitted.warnings ?? []) notice(warning);
    if (!fitted.success) for (const finding of fitted.errors) notice(finding);
  }
  return fitted.value;
}
