import { prepareHumanTouchAction } from "../../touch-contact/prepareHumanTouchAction";
import type { IMotionActionRequests } from "./IMotionActionRequests";

/** Keep the native touch arguments correlated with the bound action context. */
export function requestTouch(
  context: IMotionActionRequests["touch"][0],
  options: IMotionActionRequests["touch"][1],
): ReturnType<typeof prepareHumanTouchAction> {
  return prepareHumanTouchAction(context, options.repetition);
}
