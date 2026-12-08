import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropFlight,
} from "@automovie/interface";

import { findHumanProp } from "../../action-placement/index";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IApproach as IHumanPropCatchHandsApproach } from "../../prop-interception/human-prop-catch-hands/IApproach";
import type { Flights as HumanPropFlightFlights } from "./Flights";
import { prepareSweep as humanPropFlightPrepareSweep } from "./prepareSweep";

/**
 * A prop's flights in film order: those the performance prepared once it was
 * placed (`IAutoMovieMotionHumanPerformanceState.IPropState.flights`), or
 * those the placed performance gives now.
 * Parameter self: The performance.
 * Parameter subject: The prop.
 * Returns: Through an optional film second limiting a point-in-time read
 * during placement (full hit scans omit it, and completed performances always
 * use the final horizon), and without the hands a catch being planned takes
 * the prop with, left out of what every flight meets over their span
 * (`IAutoMovieMotionHumanPropReader.flightApproach`), the flights; a reading
 * with such hands is swept afresh, never the prepared one.
 * When the final flight does not reach a staged
 * interception.
 */
export function prepareFlights(
  self: IHumanPerformanceState,
  subject: string,
): HumanPropFlightFlights {
  const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(self, subject);
  if (state === undefined)
    return (): readonly IAutoMovieMotionHumanPropFlight.IFlight[] => [];
  const swept: HumanPropFlightFlights = humanPropFlightPrepareSweep(
    self,
    state,
  );
  return (
    through: number = Infinity,
    reserved: readonly IHumanPropCatchHandsApproach[] = [],
  ): readonly IAutoMovieMotionHumanPropFlight.IFlight[] =>
    reserved.length === 0 ? state.flights(through) : swept(through, reserved);
}
