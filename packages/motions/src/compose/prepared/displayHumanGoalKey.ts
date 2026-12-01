import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMoviePose,
} from "@automovie/interface";

import { displayHumanPosture } from "../../posture/internal/displayHumanPosture";
import type { IHumanGoalKey } from "./IHumanGoalKey";

/*
 * One key posture as it is displayed, its goals fitted once.
 */
export function prepareDisplayHumanGoalKey({
  work,
  body,
  entry: { pose },
}: IAutoMovieMotionHumanActionContext): (key: IHumanGoalKey) => IAutoMoviePose {
  return (key: IHumanGoalKey): IAutoMoviePose => {
    work?.({
      kind: "fit",
      operation: "displayHumanPosture",
      command: "prepareHumanGoalTracks",
    });
    return displayHumanPosture(body, key.posture, pose);
  };
}
