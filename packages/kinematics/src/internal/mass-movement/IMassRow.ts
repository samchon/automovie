/** One bounded sum of unknowns: `lower <= sum(factor * unknown) <= upper`. */
export interface IMassRow {
  readonly on: readonly (readonly [unknown: number, factor: number])[];
  readonly lower: number;
  readonly upper: number;

  /** Size by which it is divided, in the unit of the sum. */
  readonly unit: number;
}
