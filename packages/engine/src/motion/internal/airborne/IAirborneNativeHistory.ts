import type { IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";

import type { IPreparedPhysicalInertiaFactor } from "../../../internal/physical-inertia/IPreparedPhysicalInertiaFactor";
import type { IAirborneOwnedInstant } from "./IAirborneOwnedInstant";

/*
 * What the engine's own pure histories add to a reader of seconds.
 */
export interface IAirborneNativeHistory
  extends IAutoMovieIntegrateAirborneRotation.IHistory {
  (t: number): IAirborneOwnedInstant;

  /*
   * Set by the factories of the pure histories.
   */
  readonly native?: true;

  /*
   * A fixed shape's positive-definite tensor factor.
   */
  readonly constant?: IPreparedPhysicalInertiaFactor | undefined;

  /*
   * The seconds a fixed shape covers; absent, every second.
   */
  readonly span?: IAutoMovieIntegrateAirborneRotation.IHistorySpan | undefined;
}
