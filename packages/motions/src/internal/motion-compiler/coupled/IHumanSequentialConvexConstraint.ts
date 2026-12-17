import type { IHumanSequentialConvexRow } from "./IHumanSequentialConvexRow";

/**
 * A constraint of a sequential convex problem (`Constraint`, as
 * `ConstraintFromErrFunc` states it). Its values together violate by their sum
 * and share one merit coefficient.
 */
export interface IHumanSequentialConvexConstraint {
  /**
   * The constraint's values at a point: each 0, or each at most 0.
   */
  g: (x: readonly number[]) => readonly number[];

  /**
   * Whether the values are equalities (`EQ`); inequalities `g <= 0` (`INEQ`)
   * otherwise.
   */
  equality: boolean;

  /**
   * The variables it reads (`vars_`); every variable when absent. Its
   * numerical Jacobian is taken in these alone.
   */
  variables?: readonly number[];

  /**
   * The constraint linearised about a point where its slopes have a closed
   * form (`dfdx_`), or where it models more rows than `g` violates, as
   * `CollisionConstraint::convex` models each contact near its margin. Forward
   * differences of `g` when absent.
   */
  linearise?: (x: readonly number[]) => readonly IHumanSequentialConvexRow[];
}
