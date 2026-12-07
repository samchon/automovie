import type { IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";

import type { IAirborneOwnedInstant } from "./IAirborneOwnedInstant";
import type { IConstantFactor } from "./constant-airborne-factor/IConstantFactor";

/**
 * What the engine's own pure histories add to a reader of seconds.
 */
export interface IAirborneNativeHistory
  extends IAutoMovieIntegrateAirborneRotation.IHistory {
  (t: number): IAirborneOwnedInstant;

  /**
   * Set by the factories of the pure histories.
   */
  readonly native?: true;

  /**
   * A fixed shape's positive-definite tensor factor, bound to this history.
   */
  readonly constant?: IConstantFactor | undefined;

  /**
   * The seconds a fixed shape covers; absent, every second.
   */
  readonly span?: IAutoMovieIntegrateAirborneRotation.IHistorySpan | undefined;
}
