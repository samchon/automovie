import type { IHumanSequentialConvexConstraint } from "./IHumanSequentialConvexConstraint";
import type { IHumanSequentialConvexCost } from "./IHumanSequentialConvexCost";

/**
 * A sequential convex problem in functions
 * (`createHumanSequentialConvexProblem`).
 */
export interface IHumanSequentialConvexFunctions {
  /**
   * The costs, summed.
   */
  costs: readonly IHumanSequentialConvexCost[];

  /**
   * The constraints.
   */
  constraints: readonly IHumanSequentialConvexConstraint[];

  /**
   * Each variable's least value; `-Infinity` where unbounded.
   */
  low: readonly number[];

  /**
   * Each variable's greatest value; `Infinity` where unbounded.
   */
  high: readonly number[];
}
