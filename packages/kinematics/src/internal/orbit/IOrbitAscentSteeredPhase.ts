import type { IOrbitAscentBurn } from "./IOrbitAscentBurn";
import type { IOrbitAscentPhaseClock } from "./IOrbitAscentPhaseClock";

/** A steered part of a burn, as its integrated steps. */
export interface IOrbitAscentSteeredPhase extends IOrbitAscentPhaseClock {
  type: "steered";
  burn: IOrbitAscentBurn;

  /**
   * One row of nine numbers per knot: the seconds since the phase began, then
   * the distance, height, forward and upward speed, then their four rates.
   */
  knots: Float64Array;
}
