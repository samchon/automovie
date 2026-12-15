import type { prepareHumanArmSeedHold } from "../../prepareHumanArmSeedHold";

/**
 * A hold solved for.
 */
export interface IHoldSolved {
  /**
   * The kind.
   */
  kind: "solved";

  /**
   * Bound on the first attempt that reaches this knot.
   */
  solve?: ReturnType<typeof prepareHumanArmSeedHold>;
}
