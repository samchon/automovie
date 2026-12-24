/** The most likely value of a measure and how far a person may lie from it. */
export interface IHumanMeasureEstimate {
  /** The given value, else the conditional mean. */
  readonly value: number;

  /** Standard deviation of the measure among people with the given ones, 0 for a given one. */
  readonly deviation: number;
}
