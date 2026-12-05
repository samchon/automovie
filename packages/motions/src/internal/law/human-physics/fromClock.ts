import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBalance, IAutoMovieMotionEvent } from "@automovie/interface";

import type { IBalanced as IHumanPhysicsBalanced } from "./IBalanced";
import type { ILaw as IHumanPhysicsLaw } from "./ILaw";
import type { IClock as IHumanPhysicsClock } from "./IClock";
import type { ITiming as IHumanPhysicsTiming } from "./ITiming";
import { prepareWindow } from "./prepareWindow";
import { shift as humanPhysicsShift } from "../human-physics-2/shift";

/**
 * Borrow a named clock, materializing its events only if a positive request
 * names a local event.
 */
export function fromClock(
  params: IHumanPhysicsBalanced,
  law: IHumanPhysicsLaw,
  offset: number,
  clock: IHumanPhysicsClock,
  resolve?: IAutoMovieMotionHumanActionContext.Instant,
): IAutoMovieMotionHumanBalance.Window {
  const timing: IHumanPhysicsTiming = { end: clock.end, events: [] };
  return prepareWindow(
    humanPhysicsShift(params, law),
    offset,
    timing,
    resolve,
    (): readonly IAutoMovieMotionEvent[] => clock.events(),
  );
}
