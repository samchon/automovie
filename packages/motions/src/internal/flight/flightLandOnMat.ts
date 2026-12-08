import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanFlightMatArrival } from "../airborne-motion/prepareHumanFlightMatArrival";

/**
 * Carry the first material arrival onto a finite mat's loaded response.
 */
export function flightLandOnMat<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMatArrival<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, mat, land, frequency, travel } = props;
  return prepareHumanFlightMatArrival(context, {
    start: phases.time(props.start),
    through: phases.time(props.through),
    end: phases.time(props.end),
    clockEnd: phases.end,
    mat,
    land,
    frequency,
    travel,
  });
}
