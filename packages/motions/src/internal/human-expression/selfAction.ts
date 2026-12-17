import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSelfAction,
} from "@automovie/interface";

import type { SELF_ACTION } from "./SELF_ACTION";
import { selfActionFistPump } from "./selfActionFistPump";
import { selfActionRaise } from "./selfActionRaise";
import { selfActionRoll } from "./selfActionRoll";

/** Perform the selected roll, raise or pump. */
export function selfAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelfAction.IParams>,
): ReturnType<typeof SELF_ACTION> {
  switch (context.params.kind) {
    case "neckRoll":
    case "shoulderRoll":
      return selfActionRoll(context, context.params.kind);
    case "stretch":
    case "victory":
      return selfActionRaise(context, context.params.kind);
    case "fistPump":
      return selfActionFistPump(context);
  }
}
