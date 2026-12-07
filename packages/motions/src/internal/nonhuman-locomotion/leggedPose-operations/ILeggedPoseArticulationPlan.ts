import type { ILeggedPoseArticulationKey } from "./ILeggedPoseArticulationKey";
import type { ILeggedPoseSwingKeys } from "./ILeggedPoseSwingKeys";

/** A limb's articulation keys and its swings' keys. */
export interface ILeggedPoseArticulationPlan {
  keys: ILeggedPoseArticulationKey[];
  swings: ILeggedPoseSwingKeys[];
}
