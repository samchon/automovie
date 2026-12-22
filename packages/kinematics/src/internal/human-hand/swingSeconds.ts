import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";

import type { IHumanAction } from "../human-action/IHumanAction";

type Mechanism = Extract<IHumanAction.Part, { type: "gripDrive" }>["props"]["mechanism"];

/** Shortest rest-to-rest quintic that stays inside the tangential force budget. */
export function swingSeconds(swing: Extract<Mechanism, { type: "swing" }>, radius: number): number {
  if (!swing.load) return 0;
  const { inertia, frictionTorque, maxForce } = swing.load;
  const torque = maxForce * radius - frictionTorque;
  // Detect overflow in product or insufficient torque to overcome friction.
  if (inertia > 0 && frictionTorque >= 0 && radius > 0 && torque > 0 && torque < Infinity) {
    // For s(u) = 10u³ - 15u⁴ + 6u⁵, max |s''(u)| = 10 / sqrt(3).
    // Friction adds to the accelerating torque and assists braking.
    return Math.sqrt(10 / Math.sqrt(3) * Math.abs(swing.angle) * Q.DEG2RAD * inertia / torque);
  }
  return Infinity;
}
