import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
} from "@automovie/interface";

import { prepareHumanFlightRotation } from "../airborne-motion/prepareHumanFlightRotation";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

/**
 * Read a turning flight's seconds, angular momentum and apex for this body.
 */
export function flightMeasureRotate(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureRotate,
): IAutoMovieMotionHumanFlight.IRotateMeasure {
  return readHumanValidation(context, () => prepareHumanFlightRotation(context, props).measure, props.release);
}
