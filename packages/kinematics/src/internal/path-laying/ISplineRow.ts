/** One linear equation in which only a few neighbouring unknowns stand. */
export interface ISplineRow {
  /** The factor of each unknown by its number. */
  readonly factors: Map<number, number>;

  /** The right side, one number for each component. */
  right: readonly number[];
}
