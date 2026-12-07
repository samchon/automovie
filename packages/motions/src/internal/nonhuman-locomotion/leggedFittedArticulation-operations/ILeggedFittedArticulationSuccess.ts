import type { LeggedArticulationGuide } from "../leggedArticulation-operations/LeggedArticulationGuide";

/** A limb's fitted joint track. */
export interface ILeggedFittedArticulationSuccess {
  success: true;
  value: LeggedArticulationGuide;
}
