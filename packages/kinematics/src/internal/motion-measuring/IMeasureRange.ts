import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IEnclosed } from "./IEnclosed";

/** The values of a measure over one span. */
export interface IMeasureRange extends IEnclosed {
  /** The variant. */
  readonly type: "range";

  /** Whether the range holds at every instant, or was read at some of them. */
  readonly by: "proof" | "samples";

  /**
   * The seconds of the span that were read with the value at each, rising, the begin and the end
   * among them. It is `null` for a range that was not read this way.
   */
  readonly samples: readonly (readonly [second: number, value: number])[] | null;

  /** Bounds on the difference from each rounded sample, or from the one instant read. */
  readonly offsets?: readonly (readonly [least: number, most: number])[];

  /**
   * What the next span needs to go on from this one, such as the whole vector of a turn, or
   * `null` where `last` tells it.
   */
  readonly state: Float64Array | null;

  /** Non-fatal warnings (e.g. undecided surface refinement) carried beside a measured range. */
  readonly findings?: readonly StagedFinding[];
}
