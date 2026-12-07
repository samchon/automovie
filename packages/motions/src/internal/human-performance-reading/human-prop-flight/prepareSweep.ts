import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { collectHumanGrips } from "../../prop-custody/collectHumanGrips";
import type { IApproach as IHumanPropCatchHandsApproach } from "../../prop-interception/human-prop-catch-hands/IApproach";
import type { Flights as HumanPropFlightFlights } from "./Flights";
import type { Handover } from "./Handover";
import type { ILaunches } from "./ILaunches";
import { admitHandbacks as humanPropFlightAdmitHandbacks } from "./admitHandbacks";
import { collectLaunches } from "./collectLaunches";
import { fly as humanPropFlightFly } from "./fly";
import { prepareAdmitCaptures } from "./prepareAdmitCaptures";
import { prepareHandover } from "./prepareHandover";

/**
 * Sweep a prop's flights from the placed launches: every launch flown in film
 * order, each until the next takes custody, with the staged interceptions
 * admitted once the schedule is resolved. What the performance prepares.
 * Parameter self: The performance.
 * Parameter state: The prop.
 * Returns: Through an optional film second and without the reserved hands
 * (`prepareFlights`), the flights.
 */
export function prepareSweep(
  self: IHumanPerformanceState,
  state: IAutoMovieMotionHumanPerformanceState.IPropState,
  seat?: (flight: IAutoMovieMotionHumanPropFlight.IFlight) => void,
): HumanPropFlightFlights {
  const { prop }: IAutoMovieMotionHumanPerformanceState.IPropState = state;
  const { subject }: IAutoMovieMotionHumanProp = prop;
  const admitted: ReturnType<typeof prepareAdmitCaptures> =
    prepareAdmitCaptures(self, state);
  return (
    through: number = Infinity,
    reserved: readonly IHumanPropCatchHandsApproach[] = [],
  ): readonly IAutoMovieMotionHumanPropFlight.IFlight[] => {
    // A launch reading its own prop while its flights are swept sees the
    // flights before it.
    if (state.flying !== undefined) return state.flying;
    const { launches, filmEnd }: ILaunches = collectLaunches(
      self,
      subject,
      through,
    );
    const final: boolean = !self.resolving && through === Infinity;
    if (launches.length === 0) {
      if (final) admitted([]);
      return [];
    }
    const grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
      state.grips ?? collectHumanGrips(self, subject, prop);
    const handover: Handover = prepareHandover(grips);
    const out: IAutoMovieMotionHumanPropFlight.IFlight[] = [];
    state.flying = out;
    try {
      for (const [index, launched] of launches.entries()) {
        const flight: IAutoMovieMotionHumanPropFlight.IFlight = humanPropFlightFly(
          self,
          prop,
          grips,
          launched,
          launches[index + 1],
          filmEnd,
          reserved,
          handover,
        );
        out.push(flight);
        seat?.(flight);
      }
      if (final) {
        admitted(out);
        humanPropFlightAdmitHandbacks(self, subject, out);
      }
    } finally {
      state.flying = undefined;
    }
    return out;
  };
}
