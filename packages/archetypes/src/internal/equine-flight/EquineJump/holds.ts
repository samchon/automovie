import type { IHold } from "../../quadruped-placement/QuadrupedRideClock";

import type { IFlight } from "./IFlight";

/**
 * A planned flight's hoof-clock holds: the approach's stride adjustment, when
 * it has one, and the flight's own.
 * Parameter flight: The planned flight.
 * Returns: The holds in film order.
 */
export function holds(flight: IFlight): IHold[] {
  return flight.stretch === undefined
    ? [flight.hold]
    : [flight.stretch, flight.hold];
}
