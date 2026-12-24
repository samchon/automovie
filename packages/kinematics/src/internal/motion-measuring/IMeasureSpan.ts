import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IEnclosed } from "./IEnclosed";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";

/** One part of the time with what a measure does in it. */
export interface IMeasureSpan {
  /** Seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** Its values, or why there are none. */
  readonly value: IMeasureRange | IMeasureOpen;

  /** The measure less its lower bound, or `null` without a bound or a value. */
  readonly above: IEnclosed | null;

  /** The upper bound less the measure, or `null` without a bound or a value. */
  readonly below: IEnclosed | null;

  /**
   * Whether every value keeps the bounds within the tolerance, or none does. `null` where
   * neither is known, and where nothing was asked.
   */
  readonly keeps: boolean | null;
}
