import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanFlightOneFootSupport } from "./prepareHumanFlightOneFootSupport";

/** Bind an authored rebound window to the one-foot contact solver. */
export function prepareHumanFlightRebound<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IOneFootSupport<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, side, depth, heel, velocity, height = 0 } = props;
  return prepareHumanFlightOneFootSupport(context, {
    type: "rebound",
    start: phases.time(props.start),
    pivot: phases.time(props.pivot),
    end: phases.time(props.end),
    clockEnd: phases.end,
    side,
    depth,
    heel,
    velocity,
    height,
  });
}
