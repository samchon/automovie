/**
 * What a reading misses each row by, metres or radians: positive where a
 * one-sided row is violated, signed for a goal.
 */
export interface IHumanBodyFitMeritMisses {
  /**
   * Each support candidate: a lowest one's distance from the floor, any
   * other's depth under it.
   */
  floor: number[];

  /**
   * The centre's distance outside each edge of the base.
   */
  balance: number[];

  /**
   * Each target's misses on its rows.
   */
  goals: number[][];

  /**
   * Included-angle misses, radians, in goal order.
   */
  angles: number[];

  /**
   * Centre-position misses on its selected axes, metres.
   */
  centre: number[];

  /**
   * Each pair's overlap.
   */
  pairs: number[];
}
