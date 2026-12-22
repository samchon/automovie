import type { IConstrainedGroup } from "./IConstrainedGroup";

/**
 * A least change under equalities and inequalities.
 *
 * Variables are scaled so that half their squared length, times the weight of
 * their block, is the cost of the change, and so that one is about half of the
 * range that a variable has. That bounds the length of a step. Rows are scaled
 * so that one is the size of an error that matters.
 */
export interface IConstrainedProblem {
  /** Variables of each block. */
  readonly sizes: readonly number[];
  /** What a unit change of each block costs, above zero. One when absent. */
  readonly weights?: readonly number[];
  readonly groups: readonly IConstrainedGroup[];
  /** Fill the values of every group at a point. */
  read(point: Float64Array): void;
  /** Fill the slopes of every group at the point read last. */
  slope(): void;
}
