import type { ILeggedArticulationKey } from "../leggedArticulation-operations/ILeggedArticulationKey";

/** A fitted joint key, flagged when its sole reaches the goal's attitude. */
export interface ILeggedFittedArticulationKey extends ILeggedArticulationKey {
  flat: boolean;
}
