import type { IHingedArmScored } from "../hinged-arm-fit/IHingedArmScored";

export interface IHingedArmArticulationOpening {
  candidate: IHingedArmScored | null;
  skipped: boolean;
}
