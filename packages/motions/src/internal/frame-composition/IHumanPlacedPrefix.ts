import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

/**
 * A performer's composed actions as the last append during placement left them.
 *
 * Valid only while the person still holds the same segment array, one action
 * shorter, ending at `tail`.
 */
export interface IHumanPlacedPrefix {
  /** The segment array the record describes. */
  readonly segments: readonly IAutoMovieMotionHumanSegment[];

  /** Its length when composed. */
  readonly length: number;

  /** Its last segment when composed. */
  readonly tail: IAutoMovieMotionHumanSegment;

  /** Whether every segment binds no changing placement dependency. */
  readonly closed: boolean;
}
