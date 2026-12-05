/**
 * One squared residual `weight * r^2` with `r` linear in the coordinates.
 */
export interface IHumanArmTrajectorySmoothTerm {
  /**
   * The term's weight.
   */
  weight: number;

  /**
   * The variables the residual moves with, by index in the convex model.
   */
  index: number[];

  /**
   * Each variable's coefficient in the residual.
   */
  coef: number[];

  /**
   * The arm whose coordinates the residual's value is read from.
   */
  arm: number;

  /**
   * The coordinate, among the arm's nine.
   */
  coordinate: number;

  /**
   * The waypoints the value sums, each with its factor, in the order summed.
   */
  from: readonly (readonly [number, number])[];

  /**
   * A constant added to the value: the anchor's coordinate, negated; zero for
   * a second difference.
   */
  offset: number;
}
