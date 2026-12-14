import type { IHingedArmScored } from "../hinged-arm-fit/IHingedArmScored";

export interface IHingedArmArticulationPruned {
  chosen: IHingedArmScored | null;
  skipped: boolean;
}
