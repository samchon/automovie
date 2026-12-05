import { AutoMovieEngineQuaternion } from "@automovie/engine";

import type { IIncrementBody as IHumanSwingPumpIncrementBody } from "./IIncrementBody";
import type { PlanePoint } from "./PlanePoint";
import type { ITurningPart } from "./ITurningPart";

/**
 * The swing angle one change between the tucked and the leaning posture adds,
 * by conservation of angular momentum about the pivot while the body turns at
 * a turning point, where the swing is still (Wirkus, Rand and Ruina 1998).
 * The body is point masses at its segments' centres of mass, with Winter's
 * mass fractions and centre-of-mass ratios (Winter, Biomechanics and Motor
 * Control of Human Movement, 4th ed., Table 4.1): head, arms and trunk 0.678
 * at 0.626 of the hip-to-shoulder length, thighs 0.100 at 0.433, shanks
 * 0.0465 at 0.433 and feet 0.0145 at the ankle. The hip sits at the seat and
 * the thighs stay level; the trunk turns back by `lean` and the shanks swing
 * from hanging to level.
 * Parameter body: The rider.
 * Parameter hang: Pivot to seat, metres.
 * Parameter lean: The trunk's lean back, degrees.
 * Returns: The added swing angle, degrees.
 */
export function increment(
  body: IHumanSwingPumpIncrementBody,
  hang: number,
  lean: number,
): number {
  const mass: number = body.profile.mass;
  const trunk: number = body.measure.shoulderHeight - body.measure.hipHeight;
  const thigh: number = body.measure.thigh;
  const shank: number = body.measure.shank;

  // Positions in the swing's plane: z forward, y up, the pivot at the origin.
  const hip: PlanePoint = [0, -hang];
  const knee: PlanePoint = [thigh, -hang];
  const tilt: number = lean * AutoMovieEngineQuaternion.DEG2RAD;

  // Each part: mass, its centre of rotation, radius, start and end angle (radians from +z toward +y).
  const parts: readonly ITurningPart[] = [
    {
      mass: 0.678 * mass,
      centre: hip,
      radius: 0.626 * trunk,
      from: Math.PI / 2,
      to: Math.PI / 2 + tilt,
    },
    {
      mass: 2 * 0.0465 * mass,
      centre: knee,
      radius: 0.433 * shank,
      from: -Math.PI / 2,
      to: 0,
    },
    {
      mass: 2 * 0.0145 * mass,
      centre: knee,
      radius: shank,
      from: -Math.PI / 2,
      to: 0,
    },
  ];
  const level: number = 2 * 0.1 * mass;
  const thighAt: PlanePoint = [0.433 * thigh, -hang];

  // The internal angular momentum the turn sweeps: for a point on a
  // circle of radius r about centre c, the integral of r x dr is
  // c x (q2 - q1) + r^2 (b2 - b1).
  let swept: number = 0;
  let inertia: number = level * (thighAt[0] ** 2 + thighAt[1] ** 2);
  for (const { mass: m, centre, radius, from, to } of parts) {
    const q1: PlanePoint = [radius * Math.cos(from), radius * Math.sin(from)];
    const q2: PlanePoint = [radius * Math.cos(to), radius * Math.sin(to)];
    swept +=
      m *
      (centre[0] * (q2[1] - q1[1]) -
        centre[1] * (q2[0] - q1[0]) +
        radius * radius * (to - from));
    for (const q of [q1, q2])
      inertia +=
        (m / 2) * ((centre[0] + q[0]) ** 2 + (centre[1] + q[1]) ** 2);
  }
  return Math.abs(swept / inertia) / AutoMovieEngineQuaternion.DEG2RAD;
}
