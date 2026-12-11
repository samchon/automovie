import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
} from "@automovie/interface";

import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { prepareSeatedLeap } from "./prepareSeatedLeap";

/** Measure the release and its next descending floor crossing. */
export function measureHumanFlightLeap(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureLeap,
): IAutoMovieMotionHumanFlight.ILeapMeasure {
  return readHumanValidation(context, () => prepareSeatedLeap(context, props).measure, props.time);
}
