import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/**
 * A frame at a film second with its derivatives: what every frame read returns.
 *
 * Derivatives are analytic where the producer has them (a trajectory's closed
 * form). Otherwise they are central differences of the pure pose function at
 * the engine's plan step. No read depends on an earlier read.
 */
export interface IAutoMovieMotionFrameSample {
  /** World placement, metres. */
  transform: IAutoMovieRigidTransform;

  /** Origin velocity, world metres per second. */
  velocity: IAutoMovieVector3;

  /** Angular velocity, a world axis scaled by radians per second. */
  angularVelocity: IAutoMovieVector3;

  /** Origin acceleration, world metres per second squared. */
  acceleration: IAutoMovieVector3;
}
