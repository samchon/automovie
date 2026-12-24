import type { IAutoMovieCompilerLocation } from "../compiler";
import type { IAutoMovieTransitionKey } from "./IAutoMovieTransitionKey";

/**
 * Handles around a cut. OpenTimelineIO 363d71e8a986 track.cpp:86–89.
 *
 * The sum must be positive and shorter than each active span including
 * both handles. The central span can be shorter than the blend. Both
 * extended trims must fit their sources.
 *
 * Consecutive blends may overlap, and any number of pictures is then active.
 * They are mixed from the first to the last: each blend takes the mix of all
 * pictures before it as its outgoing picture.
 */
export interface IAutoMovieTransition {
  readonly location?: IAutoMovieCompilerLocation;
  readonly kind: "crossDissolve" | "fade";

  /**
   * Weights of the two pictures over their overlap, in place of those that
   * `kind` gives. Linear between two keys, the first at 0 and the last at 1.
   *
   * With a curve, `kind` only names the transition for an exchange format.
   *
   * @minItems 2
   */
  readonly curve?: readonly IAutoMovieTransitionKey[];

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
