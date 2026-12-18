/**
 * One value linearised about an iterate (`AffExpr`, written in the step from
 * the iterate): the value there plus each slope times its variable's step.
 */
export interface IHumanSequentialConvexRow {
  /** The value at the iterate. */
  value: number;

  /** The variables it reads, each once. */
  index: readonly number[];

  /** The value's slope in each of those variables. */
  slope: readonly number[];
}
