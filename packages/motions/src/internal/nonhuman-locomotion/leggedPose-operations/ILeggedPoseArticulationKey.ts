import type { ILeggedArticulationKey } from "../leggedArticulation-operations/ILeggedArticulationKey";

/**
 * An articulation key's time and which chord its rate takes.
 */
export interface ILeggedPoseArticulationKey {
  time: number;
  rate: ILeggedArticulationKey["rate"];
}
