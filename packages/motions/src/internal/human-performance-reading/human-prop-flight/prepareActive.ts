import type { IAutoMovieMotionHumanPerformanceState, IAutoMovieMotionHumanPropFlight } from "@automovie/interface";
import { findHumanProp } from "../../action-placement/index";
import { prepareSelectHumanFlight } from "../../prop-custody/prepareSelectHumanFlight";

/**
 * Find the latest flight still displaying this prop at the given film second.
 */
export function prepareActive(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): (
  t: number,
  since?: number,
) => IAutoMovieMotionHumanPropFlight.IFlight | undefined {
  const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(self, subject);
  if (state === undefined) return (): undefined => undefined;
  return (t, since) => {
    const active =
      state.activeFlight ?? prepareSelectHumanFlight(state.flights(t));
    return active(t, since);
  };
}
