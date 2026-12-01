import type { IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";

import type { IAirborneInstantFactor } from "./IAirborneInstantFactor";

/*
 * An airborne instant that may carry the private tensor factor it was issued
 * with.
 */
export interface IAirborneOwnedInstant
  extends IAutoMovieIntegrateAirborneRotation.IInstant {
  /*
   * The private factor; absent on an instant no native history issued.
   */
  readonly shape?: IAirborneInstantFactor;
}
