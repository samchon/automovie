import type { IHumanArmMotionBoundChain } from "./IHumanArmMotionBoundChain";

/**
 * A configuration read at a waypoint: its arms' chains and the margin its
 * reading leaves.
 */
export interface IHumanArmMotionBoundRead {
  /**
   * The waypoint.
   */
  k: number;

  /**
   * Each arm's chain.
   */
  chains: readonly IHumanArmMotionBoundChain[];

  /**
   * How far, millimetres, the read points may move with every pair kept
   * within `TOLERANCE`, by the bucket of the pairs' moving side
   * (`readHumanArmExcessBucket`, `.CROSSING`): a segment's own pairs
   * by that segment's points' motion, the two arms' pairs by both arms'.
   */
  margins: number[];
}
