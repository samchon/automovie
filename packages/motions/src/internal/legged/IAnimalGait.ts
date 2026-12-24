/** The order of the feet, the share of a pass that a foot stands, the way of a pass and its seconds. Lengths are shares of the size of the body. */
export interface IAnimalGait {
  /** The sites of the feet, each with the share of a pass by which it is later. */
  readonly feet: Readonly<Record<string, number>>;

  /** The way of a pass to the left and ahead. */
  readonly stride: { readonly x?: number; readonly z?: number };

  /** Seconds of a pass, or that many times the root of the size over the weight of the staging. */
  readonly period: number;

  /** Whether `period` counts so, as a leg swings: a foal then steps faster than its mare. */
  readonly swings?: true;

  /** Share of a pass for which a foot stands. */
  readonly duty: number;

  /** How far a foot is lifted. */
  readonly lift: number;

  /** How much lower the trunk is on the way. 0 when absent. */
  readonly sinks?: number;
}
