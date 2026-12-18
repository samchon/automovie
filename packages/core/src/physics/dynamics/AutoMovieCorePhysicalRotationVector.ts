import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotationVectorDerivative } from "../../internal/rotation/rotationVectorDerivative";
import { rotationVectorExp } from "../../internal/rotation/rotationVectorExp";
import { rotationVectorLog } from "../../internal/rotation/rotationVectorLog";
import { rotationVectorVelocity } from "../../internal/rotation/rotationVectorVelocity";

/**
 * SO(3) exponential coordinates and their left Jacobian.
 *
 * They carry the angular derivative across a pose handoff, compound rotations
 * included.
 */
export namespace AutoMovieCorePhysicalRotationVector {
  /** Read the shortest rotation vector in radians, either quaternion sign. */
  export function log(rotation: IAutoMovieQuaternion): IAutoMovieVector3 {
    return rotationVectorLog(rotation);
  }
  /** Exponentiate a rotation vector into a quaternion. */
  export function exp(vector: IAutoMovieVector3): IAutoMovieQuaternion {
    return rotationVectorExp(vector);
  }
  /**
   * Convert a spatial angular velocity into a rotation vector's derivative.
   *
   * The cot(θ/2) form stays finite at π.
   */
  export function derivative(
    vector: IAutoMovieVector3,
    velocity: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return rotationVectorDerivative(vector, velocity);
  }
  /** Convert a rotation vector's derivative into spatial angular velocity. */
  export function velocity(
    vector: IAutoMovieVector3,
    derivative: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return rotationVectorVelocity(vector, derivative);
  }
}
