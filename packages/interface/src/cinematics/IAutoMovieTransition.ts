import type { IAutoMovieCompilerLocation } from "../compiler";

/**
 * Handles around a cut. OpenTimelineIO 363d71e8a986 track.cpp:86–89.
 *
 * The sum must be positive and shorter than either played span. Both
 * extended trims must fit their sources. Overlapping blends are invalid.
 */
export interface IAutoMovieTransition {
  readonly location: IAutoMovieCompilerLocation;
  readonly kind: "crossDissolve" | "fade";

  /**
   * Production seconds the incoming shot extends before the cut.
   *
   * @minimum 0
   */
  readonly inOffset: number;

  /**
   * Production seconds the outgoing shot extends after the cut.
   *
   * @minimum 0
   */
  readonly outOffset: number;
}
