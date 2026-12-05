import type { IChange as ISteerAutoMovieCrowdGeometryChange } from "../crowd-motion/steer-auto-movie-crowd-geometry/IChange";
import type { IDiscs as ISteerAutoMovieCrowdGeometryDiscs } from "../crowd-motion/steer-auto-movie-crowd-geometry/IDiscs";

/**
 * The two meeting laws for one summed disc radius.
 */
export interface IMeeting {
  /**
   * Their first contact.
   */
  discs: ISteerAutoMovieCrowdGeometryDiscs;

  /**
   * The change of velocity that keeps them apart.
   */
  change: (
    px: number,
    pz: number,
    vx: number,
    vz: number,
    qx: number,
    qz: number,
    wx: number,
    wz: number,
  ) => ISteerAutoMovieCrowdGeometryChange;
}
