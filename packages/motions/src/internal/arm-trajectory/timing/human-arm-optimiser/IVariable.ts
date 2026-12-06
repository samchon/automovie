import type { Bound as HumanArmOptimiserBound } from "./Bound";

/**
 * A waypoint's free coordinate as the subproblem's variables.
 */
export interface IVariable {
  /**
   * The index of its position's variable.
   */
  base: number;

  /**
   * The arm.
   */
  a: number;

  /**
   * The waypoint.
   */
  k: number;

  /**
   * The coordinate.
   */
  d: number;

  /**
   * Its hard range; none for the chart's two.
   */
  bound: HumanArmOptimiserBound;

  /**
   * Whether its position stays where a hold pose pins it.
   */
  fixed: boolean;

  /**
   * The knot's own time scale.
   */
  span: number;

  /**
   * Its velocity limit.
   */
  rate: number;
}
