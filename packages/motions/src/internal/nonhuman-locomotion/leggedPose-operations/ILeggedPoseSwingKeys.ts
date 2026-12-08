import type { ILeggedPoseSwingKey } from "./ILeggedPoseSwingKey";

/** A swing's stance and peak times and its interior keys. */
export interface ILeggedPoseSwingKeys {
  stance: number;
  peak: number;
  keys: ILeggedPoseSwingKey[];
}
