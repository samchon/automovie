import type { IQuadrupedRideClockHold } from "../quadruped-placement/IQuadrupedRideClockHold";

import type { IEquineJumpFlight } from "./IEquineJumpFlight";

/**
 * A planned flight's hoof-clock holds: the approach's stride adjustment, when
 * it has one, and the flight's own.
 * @param flight The planned flight.
 * @returns The holds in film order.
 */
export function holdsEquineJump(
  flight: Pick<IEquineJumpFlight, "stretch" | "hold">,
): IQuadrupedRideClockHold[] {
  return flight.stretch === undefined
    ? [flight.hold]
    : [flight.stretch, flight.hold];
}
