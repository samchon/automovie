import type { IHingedArmScored } from "../hinged-arm-fit/IHingedArmScored";

export interface IHingedArmArticulationSweepResult {
  chosen: IHingedArmScored | null;
  skipped: boolean;
}
