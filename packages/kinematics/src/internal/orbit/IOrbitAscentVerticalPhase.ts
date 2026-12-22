import type { IOrbitAscentBurn } from "./IOrbitAscentBurn";
import type { IOrbitAscentFlight } from "./IOrbitAscentFlight";
import type { IOrbitAscentPhaseClock } from "./IOrbitAscentPhaseClock";

/** A burn straight up, whose flight has a closed form. */
export interface IOrbitAscentVerticalPhase extends IOrbitAscentPhaseClock {
  type: "vertical";
  burn: IOrbitAscentBurn;
  initial: IOrbitAscentFlight;
}
