import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionPropHold,
} from "@automovie/interface";

import { prepareHumanGripFingers } from "../partner-exchange/prepareHumanGripFingers";

/**
 * The hold the prop is left in when the action ends, with the fingers the
 * hand had closed on it at the entry and the use that grip was chosen for,
 * since the grip is the same one.
 * Parameter context: The action's context.
 * Parameter held: The held prop.
 * Returns: The hold for the plan.
 */
export function humanHeldHold(
  context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
  held: IAutoMovieMotionHumanHeld.IHeld,
): IAutoMovieMotionPropHold {
  const use: IAutoMovieMotionPropHold["use"] = context.entry.uses[held.side];
  return {
    side: held.side,
    prop: held.prop,
    start: 0,
    ...(held.site === undefined ? {} : { site: held.site }),
    ...(held.grip === undefined ? {} : { grip: held.grip }),
    ...(held.axialRoll === undefined ? {} : { axialRoll: held.axialRoll }),
    fingers: prepareHumanGripFingers(held.side)(context.entry.pose),
    ...(use === undefined ? {} : { use }),
  };
}
