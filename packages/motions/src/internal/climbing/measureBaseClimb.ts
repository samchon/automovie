import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { prepareBaseClimbCourse } from "../action-preparation/prepareBaseClimbCourse";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { readBaseClimbArrivals } from "./readBaseClimbArrivals";

/** Read the duration and limb contacts from the same course used by climb. */
export function measureBaseClimb(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureClimb,
): IAutoMovieMotionHumanBase.IClimbMeasure {
  return readHumanValidation(context, () => {
    const plan: IHumanPlan = prepareBaseClimbCourse(context, props, 0);
    return {
      duration: plan.end,
      moves: readBaseClimbArrivals(plan).length,
    };
  });
}
