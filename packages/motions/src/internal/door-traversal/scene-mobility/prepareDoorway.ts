import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanScene, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { prepareMobilityPlan } from "./prepareMobilityPlan";
import { wheelchairDoorway } from "./wheelchairDoorway";

export function prepareDoorway(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.IWheelchairDoorway>,
): IAutoMovieMotionHumanPrepared {
  return prepareMobilityPlan(context, wheelchairDoorway);
}
