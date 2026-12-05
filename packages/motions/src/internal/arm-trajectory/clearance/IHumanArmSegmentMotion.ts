/**
 * A segment's rigid motion: a point at distance `r` from its joint moves at
 * most `travel + r chord`, metres.
 */
export interface IHumanArmSegmentMotion {
  /**
   * The joint's travel, metres.
   */
  travel: number;

  /**
   * The chord a point at unit distance from the joint travels.
   */
  chord: number;
}
