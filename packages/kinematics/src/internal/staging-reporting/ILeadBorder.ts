/** Where another plane can begin to hold: all values of the leaders whose weighted sum has one value. */
export interface ILeadBorder {
  /** One for each leader. */
  readonly weights: readonly number[];
  readonly value: number;
}
