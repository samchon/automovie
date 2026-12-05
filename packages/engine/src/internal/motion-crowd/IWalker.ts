import type { IFollowResult as ISteerAutoMovieCrowdGeometryFollowResult } from "../crowd-motion/steer-auto-movie-crowd-geometry/IFollowResult";
import type { IDiscs as ISteerAutoMovieCrowdGeometryDiscs } from "../crowd-motion/steer-auto-movie-crowd-geometry/IDiscs";

/**
 * One agent with the readers its own constants fix.
 */
export interface IWalker {
  radius: number;
  speed: number;
  start: number;
  herding: number;

  /**
   * Its speed cap, metres per second.
   */
  top: number;

  /**
   * Its desired heading and speed at a place.
   */
  follow: (
    px: number,
    pz: number,
  ) => ISteerAutoMovieCrowdGeometryFollowResult;

  /** Goal following at the contact interval's desired speed. */
  contactFollow: IWalker["follow"];

  /**
   * The share of a velocity change it can take.
   */
  capacity: (vx: number, vz: number, ux: number, uz: number) => number;

  /**
   * Its first contact with a corner.
   */
  cap: ISteerAutoMovieCrowdGeometryDiscs;
}
