import { prepareHumanArmSeedHold } from "../../prepareHumanArmSeedHold";

/**
 * A hold solved for.
 */
export interface IHoldSolved {
  /**
   * The kind.
   */
  kind: "solved";

  /**
   * Its solve.
   */
  solve: ReturnType<typeof prepareHumanArmSeedHold>;
}
