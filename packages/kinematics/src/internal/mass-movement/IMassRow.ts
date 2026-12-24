/** One bounded sum of unknowns: `lower <= sum(factor * unknown) <= upper`. */
export interface IMassRow {
  readonly on: readonly (readonly [unknown: number, factor: number])[];
  readonly lower: number;
  readonly upper: number;

  /** Size by which it is divided, in the unit of the sum. */
  readonly unit: number;

  /**
   * What the row states, where a refusal has to tell how far it is missed: the region
   * of the contacts, the heights, the load, the place or the speed at the end.
   */
  readonly states?: "region" | "height" | "load" | "end" | "speed";

  /** Number of the piece that it speaks of. */
  readonly piece?: number;
}
