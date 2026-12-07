import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { prepareBaseClimbCourse } from "../action-preparation/prepareBaseClimbCourse";
import { readBaseClimbArrivals } from "./readBaseClimbArrivals";

/** Read the duration and limb contacts from the same course used by climb. */
export function measureBaseClimb(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureClimb,
): IAutoMovieMotionHumanBase.IClimbMeasure {
  try {
    const plan: IHumanPlan = prepareBaseClimbCourse(context, props, 0);
    return {
      success: true,
      duration: plan.end,
      moves: readBaseClimbArrivals(plan).length,
    };
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const { kind, axis, value, feasible, reason, fix } = error;
    return { success: false, kind, axis, value, feasible, reason, fix };
  }
}
