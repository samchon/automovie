import type { IConstrainedGroup } from "./IConstrainedGroup";

/**
 * A least change under equalities and inequalities.
 *
 * Variables are scaled so that half their squared length is the cost of the
 * change, and rows so that one is the size of an error that matters.
 */
export interface IConstrainedProblem {
  /** Variables of each block. */
  readonly sizes: readonly number[];
  readonly groups: readonly IConstrainedGroup[];
  /** Fill the values of every group at a point. */
  read(point: Float64Array): void;
  /** Fill the slopes of every group at the point read last. */
  slope(): void;
}
