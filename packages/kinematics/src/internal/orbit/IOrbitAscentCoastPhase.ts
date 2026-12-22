import type { IOrbitAscentFlight } from "./IOrbitAscentFlight";
import type { IOrbitAscentPhaseClock } from "./IOrbitAscentPhaseClock";

/** A coast with the previous stage still attached. */
export interface IOrbitAscentCoastPhase extends IOrbitAscentPhaseClock {
  type: "coast";
  initial: IOrbitAscentFlight;
}
