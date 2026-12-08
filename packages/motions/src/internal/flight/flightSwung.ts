import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
} from "@automovie/interface";

import { prepare as prepareHumanFlightSwingPrepare } from "../airborne-motion/prepare-human-flight-swing/prepare";

/**
 * Time a rope swing before authoring its phases: when the hands let go and
 * when the feet land.
 */
export function flightSwung(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IPendulum,
): IAutoMovieMotionHumanFlight.ISwung {
  return prepareHumanFlightSwingPrepare(context, props, 0).timing;
}
