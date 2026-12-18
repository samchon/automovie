import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
} from "@automovie/interface";

import { prepareFlightTetherLaw } from "./prepareFlightTetherLaw";

/** Measure the first taut and lowest instants of the cord from the displayed entry at rest. */
export function measureFlightTether(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureTether,
): IAutoMovieMotionHumanFlight.ITetherMeasure {
  const tether = prepareFlightTetherLaw(context, props, 0);
  return tether.success
    ? { ...tether, value: tether.value.measure }
    : { ...tether, value: null };
}
