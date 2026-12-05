import type { IDiscs as ISteerAutoMovieCrowdGeometryDiscs } from "./IDiscs";
import type { IHit as ISteerAutoMovieCrowdGeometryHit } from "./IHit";

/**
 * A reader of the first contact of two discs of radii summed `R` moving at constant velocities, or null: `|p
 * - u t| = R` with `p` from the agent to the other and `u` the agent's
 * velocity relative to the other; the normal at contact points toward the
 * agent. Two discs that already overlap are in contact now: time 0, the
 * normal from the other's centre toward the agent's.
 */
export function prepareDiscs(R: number): ISteerAutoMovieCrowdGeometryDiscs {
  const square: number = R * R;
  return (
    px: number,
    pz: number,
    vx: number,
    vz: number,
    qx: number,
    qz: number,
    wx: number,
    wz: number,
    separation?: number,
  ): ISteerAutoMovieCrowdGeometryHit | null => {
    const dx: number = qx - px;
    const dz: number = qz - pz;
    const ux: number = vx - wx;
    const uz: number = vz - wz;
    const a: number = ux * ux + uz * uz;
    const b: number = dx * ux + dz * uz;
    const c: number = dx * dx + dz * dz - square;
    if (c <= 0) {
      const d: number = separation ?? Math.hypot(dx, dz);
      return d < 1e-12 ? null : { time: 0, nx: -dx / d, nz: -dz / d, ux, uz };
    }
    if (a < 1e-12 || b <= 0) return null;
    const disc: number = b * b - a * c;
    if (disc <= 0) return null;
    const time: number = (b - Math.sqrt(disc)) / a;
    if (time <= 0) return null;
    const nx: number = -(dx - ux * time) / R;
    const nz: number = -(dz - uz * time) / R;
    return { time, nx, nz, ux, uz };
  };
}
