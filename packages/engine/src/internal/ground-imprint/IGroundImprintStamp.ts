import type { IGroundImprintBounds } from "./IGroundImprintBounds";

/** One admitted press: its extent, start time, concave parts and depth reader. */
export interface IGroundImprintStamp {
  bounds: IGroundImprintBounds;
  time: number;
  parts?: readonly IGroundImprintBounds[];
  read: (x: number, z: number) => number;
}
