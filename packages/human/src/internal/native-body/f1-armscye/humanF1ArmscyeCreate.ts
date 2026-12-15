import type { IAutoMovieViewPart } from "@automovie/interface";

import type { AutoMovieHumanF1Armscye } from "../../../generation/f1/AutoMovieHumanF1Armscye";
import { HUMAN_F1_ARMSCYE_PARAMS } from "../../../generation/f1/HUMAN_F1_ARMSCYE_PARAMS";
import type { IHumanArmscyeParams } from "../../trunk-connections/armscye/IHumanArmscyeParams";
import { createHumanArmscyeContact } from "../../trunk-connections/armscye/createHumanArmscyeContact";

/**
 * Generate F1's armscye contact loop by delegating to `createHumanArmscyeContact`
 * with `HUMAN_F1_ARMSCYE_PARAMS` as default.
 */
export function humanF1ArmscyeCreate(
  trunk: IAutoMovieViewPart,
  arm: IAutoMovieViewPart,
  count: number,
  rule?: AutoMovieHumanF1Armscye.IRule,
  params: IHumanArmscyeParams = HUMAN_F1_ARMSCYE_PARAMS,
): AutoMovieHumanF1Armscye.IContact {
  return createHumanArmscyeContact(trunk, arm, count, params, rule);
}
