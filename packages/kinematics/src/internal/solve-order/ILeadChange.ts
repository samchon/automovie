/** Two groups of leaders of one body that follow each other. */
export interface ILeadChange {
  /** Number of the moment at which the later one begins. */
  readonly from: number;

  /** Number of the moment at which the earlier one ends. */
  readonly to: number;

  /** Numbers of the relations of the later one. */
  readonly later: readonly number[];
}
