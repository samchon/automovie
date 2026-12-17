import type { IHumanBrowProfile } from "../../../internal/brow-appearance/IHumanBrowProfile";
import type { IHumanHairProfile } from "./IHumanHairProfile";

/** Live work counters of one appearance mount. */
export interface IHumanAppearanceProfile {
  readonly hair: IHumanHairProfile;
  readonly brow: Readonly<IHumanBrowProfile>;
}
