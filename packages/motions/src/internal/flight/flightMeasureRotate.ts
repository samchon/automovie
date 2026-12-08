import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFlightRotation } from "../airborne-motion/prepareHumanFlightRotation";

/**
 * Read a turning flight's seconds, angular momentum and apex for this body.
 */
export function flightMeasureRotate(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureRotate,
): IAutoMovieMotionHumanFlight.IRotateMeasure {
  try {
    return prepareHumanFlightRotation(context, props).measure;
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const { kind, axis, value, feasible, reason, fix } = error;
    return { success: false, kind, axis, value, feasible, reason, fix };
  }
}
