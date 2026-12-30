import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingOutcomeUndecided,
} from "@automovie/interface";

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
   * Whether the span keeps the bounds within the tolerance. A universal
   * question can be disproved by one witnessed miss. Null without a decision or a question.
   */
  readonly keeps: boolean | null;

  /** The enclosure at one observed instant straddles a decision boundary. */
  readonly uncertain?: true;

  /** Retained when projecting the crossings loses an intervening sign. */
  readonly local?: IAutoMovieStagingOutcomeUndecided.ILocal;

  /** Additional components with no readable witness in this same interval. */
  readonly hidden?: readonly IAutoMovieStagingOutcomeUndecided.ILocal[];

  /** Absolute second and magnitude of a witnessed cubic miss in the measure's unit. */
  readonly worst?: number;
  readonly peak?: number;
}
