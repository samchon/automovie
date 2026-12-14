import type { ILeggedPoseShoulder } from "./ILeggedPoseShoulder";

/** Maximum softened reach, with the shoulder origin for a mobile blade. */
export interface ILeggedPoseExtension {
  reach: number;
  shoulder?: ILeggedPoseShoulder;
}
