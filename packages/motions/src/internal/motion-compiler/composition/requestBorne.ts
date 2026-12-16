import { humanCarriedActBorne } from "../../assisted-transitions/humanCarriedActBorne";
import type { IMotionActionRequests } from "./IMotionActionRequests";

/** Keep the native borne arguments correlated with the bound action context. */
export function requestBorne(
  context: IMotionActionRequests["borne"][0],
  options: IMotionActionRequests["borne"][1],
): ReturnType<typeof humanCarriedActBorne> {
  return humanCarriedActBorne(context, options.carries, options.take);
}
