import type { IEnclosed } from "./IEnclosed";

/** The values of a measure over one span. */
export interface IMeasureRange extends IEnclosed {
  /** The variant. */
  readonly type: "range";

  /** Whether the range holds at every instant, or was read at some of them. */
  readonly by: "proof" | "samples";

  /**
   * How far the value in the middle is from the mean of both ends, for a range by samples.
   * It is 0 for a proof.
   */
  readonly bend: number;

  /**
   * What the next span needs to go on from this one, such as the whole vector of a turn, or
   * `null` where `last` tells it.
   */
  readonly state: Float64Array | null;
}
