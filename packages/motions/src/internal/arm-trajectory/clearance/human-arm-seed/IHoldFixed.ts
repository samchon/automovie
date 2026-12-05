/**
 * A hold whose pose is already solved.
 */
export interface IHoldFixed {
  /**
   * The kind.
   */
  kind: "fixed";

  /**
   * Its pose.
   */
  pose: number[][];
}
