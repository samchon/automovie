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
): IAutoMovieMotionHumanBalance.Window {
  return prepareWindow(humanPhysicsShift(params, law), offset, timing, resolve);
}
