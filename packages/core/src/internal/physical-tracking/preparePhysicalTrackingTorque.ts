import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalTracking,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { inverse } from "../rotation/quaternion/inverse";
import { multiply } from "../rotation/quaternion/multiply";

/**
 * Prepare a joint's bounded implicit PD torque (Tan, Liu & Turk 2011, stable
 * PD): the next-step damping term is solved rather than an explicit spring.
 */
export function preparePhysicalTrackingTorque(
  axes: readonly IAutoMoviePhysicalJointAxis[],
  dt: number,
): (
  current: IAutoMovieQuaternion,
  target: IAutoMovieQuaternion,
  velocity: IAutoMovieVector3,
  inertia: IAutoMovieVector3,
  strength: number,
) => IAutoMoviePhysicalTracking.IResult {
  return (
    current: IAutoMovieQuaternion,
    target: IAutoMovieQuaternion,
    velocity: IAutoMovieVector3,
    inertia: IAutoMovieVector3,
    strength: number,
  ): IAutoMoviePhysicalTracking.IResult => {
    if (dt <= 0 || strength < 0 || strength > 1)
      throw new Error("Invalid physical tracking timestep or strength");
    const delta: IAutoMovieQuaternion = multiply(target, inverse(current));
    const sign: number = delta.w < 0 ? -1 : 1;
    const norm: number = Math.hypot(delta.x, delta.y, delta.z);
    const scale: number =
      norm < 1e-12
        ? 2 * sign
        : (2 * Math.atan2(norm, Math.abs(delta.w)) * sign) / norm;
    const error: IAutoMovieVector3 = {
      x: delta.x * scale,
      y: delta.y * scale,
      z: delta.z * scale,
    };
    const result: IAutoMoviePhysicalTracking.IResult = {
      torque: { x: 0, y: 0, z: 0 },
      error,
      saturated: [],
    };
    for (const axis of axes) {
      const k: number = axis.stiffness * strength;
      const d: number = axis.damping * strength;
      const effective: number = inertia[axis.axis];
      if (effective <= 0) throw new Error("Invalid effective angular inertia");
      const raw: number =
        (k * error[axis.axis] - (d + k * dt) * velocity[axis.axis]) /
        (1 + (d * dt + k * dt * dt) / effective);
      const limit: number = axis.maximumTorque * strength;
      if (Math.abs(raw) > limit) result.saturated.push(axis.axis);
      result.torque[axis.axis] = Math.max(-limit, Math.min(limit, raw));
    }
    return result;
  };
}
