import type { IOrbitAscentBurn } from "./IOrbitAscentBurn";
import type { IOrbitAscentPhaseClock } from "./IOrbitAscentPhaseClock";

/** A segment within one burn. */
export interface IOrbitAscentPoweredPhase extends IOrbitAscentPhaseClock {
  burn: IOrbitAscentBurn;
}
