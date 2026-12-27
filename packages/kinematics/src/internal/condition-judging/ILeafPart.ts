import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasureRange } from "../motion-measuring/IMeasureRange";
import type { IMeasureSpan } from "../motion-measuring/IMeasureSpan";

/** What is known of one leaf of a predicate over one span. */
export interface ILeafPart extends Pick<IMeasureSpan, "local" | "worst" | "hidden"> {
  /** Why the clock or arithmetic cannot resolve this otherwise defined measure. */
  readonly stalled?: string;

  /** An end of a polynomial span touches the tolerated boundary of a condition. */
  readonly touch?: true;

  readonly interval: IAutoMovieMotionInterval;

  /**
   * By how much it is missed, as a share of its tolerance: 0 where nothing is missing, above
   * 1 where it is false, and infinite for something that is only there or not.
   */
  readonly miss: IEnclosed;

  /** The greatest miss that a value in it is known to have. Its bound can be greater. */
  readonly reached: number;

  /** Whether the miss is bounded at every instant or only where it was read. */
  readonly by: "proof" | "samples";

  /** What its measure lacks, or `null` when it was measured. */
  readonly missing: string | null;

  /** The measured values, from which the span behind it goes on. `null` without a measure. */
  readonly value: IMeasureRange | null;
}
