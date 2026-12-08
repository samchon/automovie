import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
} from "@automovie/interface";

import { HumanPhysicsActionSecond } from "../HumanPhysicsActionSecond";
import { HumanPhysicsAdmitWindow } from "../HumanPhysicsAdmitWindow";
import { HumanPhysicsInvalid } from "../HumanPhysicsInvalid";
import type { Bound as HumanPhysicsActionSecondBound } from "../human-physics-action-second/Bound";
import type { ITiming as IHumanPhysicsTiming } from "./ITiming";
import type { Shift as HumanPhysicsShift } from "./Shift";

/**
 * Resolve the opening before asking a named clock for a closing event.
 */
export function prepareWindow(
  active: HumanPhysicsShift,
  offset: number,
  timing: IHumanPhysicsTiming,
  resolve: IAutoMovieMotionHumanActionContext.Instant | undefined,
  clockEvents?: () => readonly IAutoMovieMotionEvent[],
): IAutoMovieMotionHumanBalance.Window {
  if (active === null || active.weight === 0) return null;
  const opening: HumanPhysicsActionSecondBound = HumanPhysicsActionSecond(
    active.from,
    "from",
    offset,
    timing,
    resolve,
  );
  const events: readonly IAutoMovieMotionEvent[] | undefined =
    opening.kind === "events" ? clockEvents?.() : undefined;
  const start: number =
    opening.kind === "second"
      ? opening.value
      : opening.read(events ?? timing.events);
  const closing: HumanPhysicsActionSecondBound = HumanPhysicsActionSecond(
    active.to,
    "to",
    offset,
    timing,
    resolve,
  );
  const end: number =
    closing.kind === "second"
      ? closing.value
      : closing.read(events ?? clockEvents?.() ?? timing.events);
  if (end < start)
    throw HumanPhysicsInvalid("to", end, "end at or after the opening bound");
  if (end < 0 || timing.end < start) return null;
  return HumanPhysicsAdmitWindow(active, start, end);
}
