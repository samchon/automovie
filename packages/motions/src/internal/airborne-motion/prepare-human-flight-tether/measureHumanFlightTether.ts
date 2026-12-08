import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightTethered,
} from "@automovie/interface";

import { prepareTether as prepareHumanFlightTetherPrepareTether } from "./prepareTether";

/** Measure the first downward turning point from the displayed entry at rest. */
export function measureHumanFlightTether(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureTether,
): IAutoMovieMotionHumanFlightTethered {
  return prepareHumanFlightTetherPrepareTether(context, props, 0).measure;
}
