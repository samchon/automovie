import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelFrame } from "./ILevelFrame";
import type { IMassPoint } from "./IMassPoint";

/**
 * Leave a newly planted hinge room to bend with the approaching mass.
 *
 * At constant relative height the cosine rule gives the rate of cos(theta)
 * as the horizontal displacement dotted with its rate, divided by the
 * product of the lengths. Dividing that rate by sin(theta) gives the
 * hinge speed. The curvature term of the angular acceleration
 * is then bounded by rate² / sin³(theta). Even where the rate vanishes,
 * the squared relative speed contributes speed² / (a b sin(theta)).
 * At extension the two terms add. Bound their sum before the pose
 * check accounts for vertical motion and relative acceleration.
 */
export function landingHeight(
  reaches: readonly AutoMovieKinematicsMassMovement.IReach[],
  before: readonly AutoMovieKinematicsMassMovement.IReach[] | undefined,
  second: number,
  { place, rate }: IMassPoint,
  { enter }: Pick<ILevelFrame, "enter">,
  high: number,
): number {
  for (const { bars, middle, fixed, bendSpeed, bendAcceleration, branch } of reaches) {
    // A point on the same limb may have been in contact before landing
    // without fixing the end of this two-bar chain.
    if (!fixed || !bars || !(bendSpeed || bendAcceleration) || branch === undefined ||
      before?.some((one) => one.fixed && one.branch === branch && one.bars &&
        one.bars[0] === bars[0] && one.bars[1] === bars[1])) continue;
    const position = new Float64Array(3);
    const velocity = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(middle, second, "right", position, velocity);
    const centre = enter({ x: position[0]!, y: position[1]!, z: position[2]! });
    const speed = enter({ x: velocity[0]!, y: velocity[1]!, z: velocity[2]! });
    const x = place.x - centre.x;
    const z = place.z - centre.z;
    const vx = rate.x - speed.x;
    const vz = rate.z - speed.z;
    if (vx === 0 && vz === 0) continue;
    const radial = x * vx + z * vz;
    const [a, b] = bars;
    const change = radial / (a * b);
    const sine = bendSpeed ? change / AutoMovieGeometryMath.radians(bendSpeed) : 0;
    const limit = bendAcceleration ? AutoMovieGeometryMath.radians(bendAcceleration) : 0;
    const curvature = limit ? change * change / limit : 0;
    const travel = limit ? (vx * vx + vz * vz) / (a * b * limit) : 0;
    // With s = sin(theta), bound |cos(theta)| by one. The least
    // admissible s satisfies s²(s - travel) = curvature. The sum of
    // the separate bounds is an upper bracket. Newton steps from it
    // stay above the root because the polynomial is convex there.
    let bend = travel;
    if (curvature > 0) {
      bend += AutoMovieGeometryBinary64Operations.powBinary64(curvature, 1 / 3);
      if (travel > 0)
        for (let step = 0; step < 8; ++step) {
          const residual = bend * bend * (bend - travel) - curvature;
          const next = bend - residual / (bend * (3 * bend - 2 * travel));
          if (next >= bend) break;
          bend = next;
        }
    }
    // At a right angle the curvature term vanishes exactly. A sum
    // bounded with |cos(theta)| <= 1 can demand more than that even
    // though both the travel and speed fit at the right angle.
    if (bend > 1 && travel <= 1) bend = 1;
    const square = Math.max(sine * sine, bend * bend);
    // Beyond a right angle the ordinary reach and pose checks must
    // decide an infeasible speed or transverse acceleration.
    if (square === 0 || square > 1) continue;
    const rise = a * a + b * b + 2 * a * b * Math.sqrt(1 - square) - x * x - z * z;
    if (rise > 0) high = Math.min(high, centre.y + Math.sqrt(rise));
  }
  return high;
}
