import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
} from "@automovie/interface";

import { shift as humanPhysicsShift } from "../human-physics-2/shift";
import type { IBalanced as IHumanPhysicsBalanced } from "./IBalanced";
import type { IClock as IHumanPhysicsClock } from "./IClock";
import type { ILaw as IHumanPhysicsLaw } from "./ILaw";
import type { ITiming as IHumanPhysicsTiming } from "./ITiming";
import { prepareWindow } from "./prepareWindow";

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
