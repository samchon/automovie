import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { measureCrabWalkCycleCount } from "../floor-support/travel/measureCrabWalkCycleCount";

/**
 * Counts the whole strides of a chest-up crawl before timing its travel.
 */
export function baseCrabCycles(
  context: IAutoMovieMotionHumanActionContext,
  to: IAutoMovieVector3,
): number {
  return measureCrabWalkCycleCount(to, context.body.measure.stature);
}
