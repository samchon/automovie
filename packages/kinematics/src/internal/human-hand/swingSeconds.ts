import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieMotionHumanOperateMechanismHinge } from "@automovie/interface";

/** Shortest rest-to-rest quintic that stays inside the tangential force budget. */
export function swingSeconds(
  degrees: number,
  load: IAutoMovieMotionHumanOperateMechanismHinge.ILoad | undefined,
  radius: number,
): number {
  if (!load) return 0;
  const { inertia, frictionTorque, maxForce } = load;
  const torque = maxForce * radius - frictionTorque;
  // Detect overflow in product or insufficient torque to overcome friction.
  if (
    inertia > 0 &&
    frictionTorque >= 0 &&
    radius > 0 &&
    torque > 0 &&
    torque < Infinity
  ) {
    // For s(u) = 10u³ - 15u⁴ + 6u⁵, max |s''(u)| = 10 / sqrt(3).
    // Friction adds to the accelerating torque and assists braking.
    return Math.sqrt(
      10 / Math.sqrt(3) * Math.abs(degrees) * Q.DEG2RAD * inertia / torque,
    );
  }
  return Infinity;
}
