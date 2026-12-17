import type { IChange as ISteerAutoMovieCrowdGeometryChange } from "./IChange";
import { TIE as STEER_AUTO_MOVIE_CROWD_GEOMETRY_TIE } from "./TIE";

/**
 * A reader of the smallest change `u` of an agent's velocity relative to another's that
 * leaves the other's velocity obstacle, truncated at a time horizon, and the
 * direction of the half-plane boundary it defines, the admissible side on its
 * left: the construction of optimal reciprocal collision avoidance (van den
 * Berg, Guy, Lin and Manocha 2011, section 5.1), before either agent takes
 * its share. A relative velocity within `TIE` of the cone's axis, relative to
 * the two lengths, takes the right leg, so the choice of side does not turn
 * on the rounding of where the scene stands. Two discs that already overlap
 * are separated within one step `step` instead of the horizon. Coordinates
 * are the floor's `x` and `z` as the plane's two.
 *
 * Read from the other agent's side, every input difference is negated and
 * every operation is odd or even in them, so each nonzero component is
 * exactly this one negated; the one exception is two overlapping discs with
 * no separating velocity, whose fallback direction does not turn with the
 * pair.
 * Parameter R: The two radii summed, metres.
 * Parameter horizon: The time horizon, seconds.
 * Parameter step: The integration step, seconds, for an overlap.
 * Returns: A reader of the boundary's unit direction and the change, metres per
 * second, by the agent's place, metres, and velocity, metres per second, and
 * the other's.
 */
export function prepareChange(
  R: number,
  horizon: number,
  step: number,
): (
  px: number,
  pz: number,
  vx: number,
  vz: number,
  qx: number,
  qz: number,
  wx: number,
  wz: number,
) => ISteerAutoMovieCrowdGeometryChange {
  const square: number = R * R;
  const far: number = 1 / horizon;
  const soon: number = 1 / step;
  const farthest: number = R * far;
  const soonest: number = R * soon;
  return (
    px: number,
    pz: number,
    vx: number,
    vz: number,
    qx: number,
    qz: number,
    wx: number,
    wz: number,
  ): ISteerAutoMovieCrowdGeometryChange => {
    const rx: number = qx - px;
    const rz: number = qz - pz;
    const ux: number = vx - wx;
    const uz: number = vz - wz;
    const distance2: number = rx * rx + rz * rz;
    if (distance2 > square) {
      // Not colliding: the cone truncated at the horizon.
      const sx: number = ux - far * rx;
      const sz: number = uz - far * rz;
      const s2: number = sx * sx + sz * sz;
      const dot: number = sx * rx + sz * rz;
      if (dot < 0 && dot * dot > square * s2) {
        // The cut-off disc.
        const s: number = Math.sqrt(s2);
        const nx: number = sx / s;
        const nz: number = sz / s;
        return {
          dx: nz,
          dz: -nx,
          x: (farthest - s) * nx,
          z: (farthest - s) * nz,
        };
      }
      // The nearer leg.
      const leg: number = Math.sqrt(distance2 - square);
      // A relative velocity on the cone's axis names no leg; within the rounding of the inputs the right leg is taken, so a pair met head-on or in file passes the same way however the scene is placed.
      const cross: number = rx * sz - rz * sx;
      const left: boolean =
        Math.abs(cross) > STEER_AUTO_MOVIE_CROWD_GEOMETRY_TIE * Math.sqrt(distance2 * s2) &&
          cross > 0;
      const dx: number = left
        ? (rx * leg - rz * R) / distance2
        : -(rx * leg + rz * R) / distance2;
      const dz: number = left
        ? (rx * R + rz * leg) / distance2
        : -(-rx * R + rz * leg) / distance2;
      const along: number = ux * dx + uz * dz;
      return { dx, dz, x: along * dx - ux, z: along * dz - uz };
    }
    // Colliding: separated within one step.
    const sx: number = ux - soon * rx;
    const sz: number = uz - soon * rz;
    const s: number = Math.hypot(sx, sz);
    if (!(s >= 1e-12)) return { dx: 0, dz: -1, x: soonest - 1, z: 0 };
    const nx: number = sx / s;
    const nz: number = sz / s;
    return {
      dx: nz,
      dz: -nx,
      x: (soonest - s) * nx,
      z: (soonest - s) * nz,
    };
  };
}
