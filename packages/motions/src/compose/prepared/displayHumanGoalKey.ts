import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMoviePose,
} from "@automovie/interface";

import { displayHumanPosture } from "../../posture/internal/displayHumanPosture";
import type { IHumanGoalKey } from "./IHumanGoalKey";

/*
 * One key posture as it is displayed, its goals fitted once.
 */
export function prepareDisplayHumanGoalKey(
  context: IAutoMovieMotionHumanActionContext,
): (key: IHumanGoalKey) => IAutoMoviePose {
  return (key: IHumanGoalKey): IAutoMoviePose => {
    context.work?.({
      kind: "fit",
      operation: "displayHumanPosture",
      command: "prepareHumanGoalTracks",
    });
    return displayHumanPosture(context.body, key.posture, context.entry.pose);
  };
}
