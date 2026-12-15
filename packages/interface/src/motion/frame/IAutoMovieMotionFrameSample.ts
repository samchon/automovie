import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * A world frame and its motion at the queried instant on the producer's clock.
 */
export interface IAutoMovieMotionFrameSample {
  /** Frame placement in world space, with translation in metres. */
  transform: IAutoMovieRigidTransform;

  /** Origin velocity, world metres per second. */
  velocity: IAutoMovieVector3;

  /** World axis of rotation scaled by angular speed in radians per second. */
  angularVelocity: IAutoMovieVector3;

  /** Origin acceleration, world metres per second squared. */
  acceleration: IAutoMovieVector3;
}
