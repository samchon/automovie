import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
} from "@automovie/interface";

import { measureHumanFlightTether } from "../airborne-motion/prepare-human-flight-tether/measureHumanFlightTether";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

/**
 * Measure the first taut and lowest instants of the virtual cord from rest.
 */
export function flightMeasureTether(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureTether,
): IAutoMovieMotionHumanFlight.ITetherMeasure {
  return readHumanValidation(context, () => measureHumanFlightTether(context, props));
}
