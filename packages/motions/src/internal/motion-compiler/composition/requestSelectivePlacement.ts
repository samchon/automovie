import { custodyPrepareSelectivePlacement } from "../../custody/custodyPrepareSelectivePlacement";
import type { IMotionActionRequests } from "./IMotionActionRequests";

/** Bind the staged placement to the performer who owns both items. */
export function requestSelectivePlacement(
  context: IMotionActionRequests["selectivePlacement"][0],
): ReturnType<typeof custodyPrepareSelectivePlacement> {
  return custodyPrepareSelectivePlacement(context, context.params);
}
