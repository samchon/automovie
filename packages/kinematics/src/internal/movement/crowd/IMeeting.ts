import type { IChange } from "./IChange";
import type { IDiscs } from "./IDiscs";

/**
 * The two meeting laws for one summed disc radius.
 */
export interface IMeeting {
  /**
   * Their first contact.
   */
  discs: IDiscs;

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
  ) => IChange;
}
