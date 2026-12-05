import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { readRotationVectorExponential } from "../internal/rotation/readRotationVectorExponential";

/**
 * SO(3) exponential coordinates and their left Jacobian.
 *
 * They carry the angular derivative across a pose handoff, compound rotations
 * included.
 */
export namespace AutoMovieEnginePhysicalRotationVector {
  /** Read the shortest rotation vector in radians, either quaternion sign. */
  export function log(rotation: IAutoMovieQuaternion): IAutoMovieVector3 {
    const norm: number = Math.hypot(rotation.x, rotation.y, rotation.z);
    const sign: number = rotation.w < 0 ? -1 : 1;
    const scale: number =
      norm > 1e-12
        ? (2 * Math.atan2(norm, Math.abs(rotation.w)) * sign) / norm
        : 2 * sign;
    return {
      x: rotation.x * scale,
      y: rotation.y * scale,
      z: rotation.z * scale,
    };
  }
  /** Exponentiate a rotation vector into a quaternion. */
  export function exp(vector: IAutoMovieVector3): IAutoMovieQuaternion {
    return readRotationVectorExponential(
      vector,
      AutoMovieEngineVector3.length(vector),
    );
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
    const angle: number = AutoMovieEngineVector3.length(vector);
    const factor: number =
      angle > 1e-5
        ? (1 - angle / (2 * Math.tan(angle / 2))) / (angle * angle)
        : 1 / 12 + (angle * angle) / 720;
    const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      vector,
      velocity,
    );
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.subtract(
        velocity,
        AutoMovieEngineVector3.scale(cross, 0.5),
      ),
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.cross(vector, cross),
        factor,
      ),
    );
  }
  /** Convert a rotation vector's derivative into spatial angular velocity. */
  export function velocity(
    vector: IAutoMovieVector3,
    derivative: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const angle: number = AutoMovieEngineVector3.length(vector);
    const first: number =
      angle > 1e-5
        ? (1 - Math.cos(angle)) / (angle * angle)
        : 0.5 - (angle * angle) / 24;
    const second: number =
      angle > 1e-5
        ? (angle - Math.sin(angle)) / angle ** 3
        : 1 / 6 - (angle * angle) / 120;
    const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      vector,
      derivative,
    );
    return AutoMovieEngineVector3.add(
      derivative,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(cross, first),
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.cross(vector, cross),
          second,
        ),
      ),
    );
  }
}
