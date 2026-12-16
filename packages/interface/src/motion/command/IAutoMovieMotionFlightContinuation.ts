import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieProjectileState } from "../../physics/IAutoMovieProjectileState";
import type { IAutoMovieMotionFlightReader } from "./IAutoMovieMotionFlightReader";

/**
 * Outgoing flight after one bounce. The arc ends at the earlier of the
 * launch window's end and the next contact with the same plane. At a
 * return to the plane the endpoint still carries the incoming velocity.
 */
export interface IAutoMovieMotionFlightContinuation extends IAutoMovieMotionFlightReader {
  /** World state immediately after impact. */
  readonly after: IAutoMovieProjectileState;

  /** Constant world angular velocity over the outgoing arc in radians per second. */
  readonly spin: IAutoMovieVector3;
}
