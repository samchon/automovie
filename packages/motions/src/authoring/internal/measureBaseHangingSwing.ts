import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareBaseHangingSwingPlan as prepareSwing } from "./prepareBaseHangingSwingPlan";

/** Measure a rigid body's pendulum about a fixed line through its entry grips. */
export function measureBaseHangingSwing(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureSwing,
): IAutoMovieMotionHumanBase.ISwingMeasure {
  try {
    return prepareSwing(context, props, 0).measure;
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const { kind, axis, value, feasible, reason, fix } = error;
    return { success: false, kind, axis, value, feasible, reason, fix };
  }
}
