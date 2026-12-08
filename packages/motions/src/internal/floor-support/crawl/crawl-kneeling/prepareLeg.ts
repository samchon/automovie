import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICrawlTuckedFoot } from "../ICrawlTuckedFoot";
import type { prepareHumanFootAt } from "../prepareHumanFootAt";

/** A tucked foot travels with its knee and keeps its contact geometry. */
export function prepareLeg(
  tuck: ICrawlTuckedFoot,
  place: ReturnType<ReturnType<typeof prepareHumanFootAt>>,
  contact: IAutoMovieVector3,
): (knee: IAutoMovieVector3) => IAutoMovieHumanLimbGoal {
  return (knee: IAutoMovieVector3): IAutoMovieHumanLimbGoal => {
    const placement: IAutoMovieMotionHumanFoot.IPlacement =
      place(AutoMovieEngineVector3.add(knee, tuck.offset));
    return {
      point: placement.ankle,
      rotation: placement.rotation,
      bend: knee,
      contact: { ...contact },
    };
  };
}
