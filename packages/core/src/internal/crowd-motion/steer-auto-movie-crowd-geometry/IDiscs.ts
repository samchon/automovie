import type { IHit as ISteerAutoMovieCrowdGeometryHit } from "./IHit";

/**
 * The first contact of two discs, by the agent's place and velocity and the
 * other's.
 */
export interface IDiscs {
  (
    px: number,
    pz: number,
    vx: number,
    vz: number,
    qx: number,
    qz: number,
    wx: number,
    wz: number,
  separation?: number,
  ): ISteerAutoMovieCrowdGeometryHit | null;
}
