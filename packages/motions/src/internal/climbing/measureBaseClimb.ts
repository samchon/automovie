import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import type { IHumanPlan } from "../../internal/action-preparation/IHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareBaseClimbCourse as prepareCourse } from "../action-preparation/prepareBaseClimbCourse";
import { readBaseClimbArrivals as arrivals } from "./readBaseClimbArrivals";

/** Read the duration and limb contacts from the same course used by climb. */
export function measureBaseClimb(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureClimb,
): IAutoMovieMotionHumanBase.IClimbMeasure {
  try {
    const plan: IHumanPlan = prepareCourse(context, props, 0);
    return { success: true, duration: plan.end, moves: arrivals(plan).length };
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const { kind, axis, value, feasible, reason, fix } = error;
    return { success: false, kind, axis, value, feasible, reason, fix };
  }
}
