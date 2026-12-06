
import type { IWallGap } from "./IWallGap";

export interface IWallMiss extends IWallGap {
  time: number;
  bone: string;
  shape: string;
}
