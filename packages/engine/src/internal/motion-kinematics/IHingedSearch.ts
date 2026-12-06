import { prepareHingedArmArticulation } from "../hinged-arm-articulation/prepareHingedArmArticulation";

/**
 * The search of one fixed set of options.
 */
export type IHingedSearch = ReturnType<
  typeof prepareHingedArmArticulation
>;
