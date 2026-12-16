import type { AutoMovieCorePhysicalProjectile } from "@automovie/core";
import type {
  IAutoMovieMotionFlightImpact,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { FLIGHT_CONTACT } from "./FLIGHT_CONTACT";
import type { IFlightLaunch } from "./IFlightLaunch";

/** Contact bound to the original launch and the same material motion. */
export interface IFlightImpact extends IAutoMovieMotionFlightImpact {
  /** Leg supplying the radius, acceleration and closing time. */
  readonly [FLIGHT_CONTACT]: IFlightLaunch;

  /** Contact classification before applying an impulse. */
  readonly type: AutoMovieCorePhysicalProjectile.IPlaneContact["type"];

  /** Surface velocity used for both detection and response. */
  readonly surface: IAutoMovieVector3;
}
