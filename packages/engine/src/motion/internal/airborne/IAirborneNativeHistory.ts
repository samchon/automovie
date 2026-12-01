import type { IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";

import type { physicalInertiaFactor } from "../../../physics/internal/physicalInertiaFactor";
import type { AutoMovieEngineMotionAirborneRotation } from "../../AutoMovieEngineMotionAirborneRotation";
import type { IAirborneOwnedInstant } from "./IAirborneOwnedInstant";

/*
 * What the engine's own pure histories add to a reader of seconds.
 */
export interface IAirborneNativeHistory
  extends IAutoMovieIntegrateAirborneRotation.IHistory {
  (seconds: number): IAirborneOwnedInstant;

  /*
   * Set by the factories of the pure histories.
   */
  readonly native?: true;

  /*
   * A fixed shape's positive-definite tensor factor.
   */
  readonly constant?: physicalInertiaFactor.IPrepared | undefined;

  /*
   * The seconds a fixed shape covers; absent, every second.
   */
  readonly span?: AutoMovieEngineMotionAirborneRotation.IConstantSpan | undefined;
}
