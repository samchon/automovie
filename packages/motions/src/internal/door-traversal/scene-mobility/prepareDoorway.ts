import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanScene, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { prepareMobilityPlan } from "./prepareMobilityPlan";
import { wheelchairDoorway } from "./wheelchairDoorway";

/**
 * Prepares a wheelchair passage through a doorway through the shared mobility plan.
 */
export function prepareDoorway(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanScene.IWheelchairDoorway>,
): IAutoMovieMotionHumanPrepared {
  return prepareMobilityPlan(context, wheelchairDoorway);
}
