import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieProjectile } from "./IAutoMovieProjectile";

/** The `kind: "flight"` variant of `Segment`. */
export interface IAutoMovieProjectileContinueSegmentFlight {
  /** A new flight, whose own time zero is `from`. */
  kind: "flight";

  /**
   * Start on the original flight's launch clock, seconds; sample at or after
   * this instant.
   */
  start: number;

  /**
   * Continuation flight with its own time zero at from; retained nested
   * gravity and attitude data must not be mutated.
   */
  projectile: IAutoMovieProjectile;

  /**
   * The ball's angular velocity leaving the bounce, world radians per second,
   * which no torque changes in flight; present only after a bounce given a
   * `ball`.
   */
  spin?: IAutoMovieVector3;
}
