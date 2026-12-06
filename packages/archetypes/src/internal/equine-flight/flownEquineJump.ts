import type { IQuadrupedStridePlanPlan } from "../quadruped-gait/IQuadrupedStridePlanPlan";

import type { IEquineJumpCandidate } from "./IEquineJumpCandidate";
import type { IEquineJumpFlight } from "./IEquineJumpFlight";

/**
 * A candidate's flight of a given length, held on its unheld trial's clock, its
 * approach adjusted by a shift spread over a window before the push-off.
 * @param strides The unheld trial's stride plan.
 * @param candidate The candidate's event phases.
 * @param seconds The flight's seconds from final hind liftoff to first
 * fore landing.
 * @param shift Film seconds the approach moves the takeoff, positive later.
 * @param window Film seconds before the push-off the shift spreads over.
 * @returns The flight.
 */
export function flownEquineJump(
  strides: IQuadrupedStridePlanPlan,
  candidate: IEquineJumpCandidate,
  seconds: number,
  shift: number = 0,
  window: number = 0,
): IEquineJumpFlight {
  function at(phase: number): number {
    return strides.secondsAt(phase);
  }
  return {
    moved: candidate.moved,
    hold: {
      start: at(candidate.hold) + shift,
      duration: seconds - (at(candidate.landing) - at(candidate.takeoff)),
    },
    ...(shift === 0
      ? {}
      : {
          stretch: {
            start: at(candidate.push) - window,
            duration: shift,
            over: window,
          },
        }),
    phase: candidate.hold,
    takeoff: candidate.takeoff,
    landing: candidate.landing,
    approach: candidate.approach,
    recovery: candidate.recovery,
    push: candidate.push,
    absorb: candidate.absorb,
  };
}
