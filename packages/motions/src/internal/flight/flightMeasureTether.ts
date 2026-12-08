import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { measureHumanFlightTether } from "../airborne-motion/prepare-human-flight-tether/measureHumanFlightTether";

/**
 * Measure the first taut and lowest instants of the virtual cord from rest.
 */
export function flightMeasureTether(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureTether,
): IAutoMovieMotionHumanFlight.ITetherMeasure {
  try {
    return measureHumanFlightTether(context, props);
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const { kind, axis, value, feasible, reason, fix } = error;
    return { success: false, kind, axis, value, feasible, reason, fix };
  }
}
