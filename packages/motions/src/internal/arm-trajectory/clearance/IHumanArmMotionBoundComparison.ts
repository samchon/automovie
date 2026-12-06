import type { IHumanArmMotionBoundState } from "./IHumanArmMotionBoundState";
import type { IHumanArmMotionBoundChain } from "./IHumanArmMotionBoundChain";

/**
 * A configuration to certify, its chains and coordinate terms read once
 * however many readings it is compared with.
 */
export interface IHumanArmMotionBoundComparison extends IHumanArmMotionBoundState {
  /**
   * Each arm's chain.
   */
  chains: readonly IHumanArmMotionBoundChain[];

  /**
   * Whether its coordinate terms keep within `TOLERANCE`.
   */
  ranged: boolean;
}
