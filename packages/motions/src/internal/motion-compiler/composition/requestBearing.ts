import { humanCarriedActBearing } from "../../assisted-transitions/humanCarriedActBearing";
import type { IMotionActionRequests } from "./IMotionActionRequests";

/** Keep the native bearing arguments correlated with the bound action context. */
export function requestBearing(
  context: IMotionActionRequests["bearing"][0],
  options: IMotionActionRequests["bearing"][1],
): ReturnType<typeof humanCarriedActBearing> {
  return humanCarriedActBearing(context, options.carries, options.take);
}
