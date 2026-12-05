import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IJumpEndpointsEnds } from "./IJumpEndpointsEnds";
import { type IJumpFlightFlight } from "./IJumpFlightFlight";
import type { IJumpLandingLanding } from "./IJumpLandingLanding";

/**
 * The flight to the caught landing.
 */
export interface IJumpCaptureCapture {
  /**
   * The centre of mass at take-off.
   */
  comT: IAutoMovieVector3;

  /**
   * The caught landing.
   */
  caught: IJumpLandingLanding;

  /**
   * The endpoints to the caught landing.
   */
  caughtEnds: IJumpEndpointsEnds;

  /**
   * The centre of mass at the caught touchdown.
   */
  caughtCentre: IAutoMovieVector3;

  /**
   * The vertical take-off speed, metres a second.
   */
  vy: IJumpFlightFlight["vy"];

  /**
   * The flight's time, seconds.
   */
  T: IJumpFlightFlight["T"];

  /**
   * The centre's launch velocity.
   */
  launch: IJumpFlightFlight["launch"];

  /**
   * The centre's landing velocity.
   */
  land: IJumpFlightFlight["land"];
}
