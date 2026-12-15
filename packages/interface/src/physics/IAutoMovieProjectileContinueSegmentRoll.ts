import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** The `kind: "roll"` variant of `Segment`. */
export interface IAutoMovieProjectileContinueSegmentRoll {
  /** A roll from `origin` until `until`, then at rest. */
  kind: "roll";

  /**
   * Start on the original flight's launch clock, seconds; sample at or after
   * this instant.
   */
  start: number;

  /** World flight-point position at the start of rolling, metres. */
  origin: IAutoMovieVector3;

  /** Velocity at the roll's start, m/s, along the surface. */
  velocity: IAutoMovieVector3;

  /** Deceleration, m/s². */
  deceleration: number;

  /**
   * Seconds since the launch it comes to rest; Infinity on a frictionless
   * roll.
   */
  end: number;

  /**
   * Held world attitude from contact; absent if the source flight has no
   * attitude. The continuation does not integrate rolling rotation.
   */
  rotation?: IAutoMovieQuaternion;
}
