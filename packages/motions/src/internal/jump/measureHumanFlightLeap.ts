import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareSeatedLeap } from "./prepareSeatedLeap";

/** Measure the release and its next descending floor crossing. */
export function measureHumanFlightLeap(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureLeap,
): IAutoMovieMotionHumanFlight.ILeapMeasure {
  try {
    return prepareSeatedLeap(context, props).measure;
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const { kind, axis, value, feasible, reason, fix } = error;
    return { success: false, kind, axis, value, feasible, reason, fix };
  }
}
