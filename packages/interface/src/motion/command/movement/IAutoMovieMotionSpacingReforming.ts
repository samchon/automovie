import type { IAutoMovieMotionHumanFormation } from "../../human/templates/interaction/IAutoMovieMotionHumanFormation";
import type { IAutoMovieMotionHumanManoeuvre } from "../../human/templates/interaction/IAutoMovieMotionHumanManoeuvre";
import type { IAutoMovieMotionSpacingWalker } from "./IAutoMovieMotionSpacingWalker";

/**
 * Performers who go from their places in one formation to their places in
 * another, with no two crossing one point at once.
 *
 * A block on a straight way keeps together at its slowest member's pace. On a
 * wheel each step grows with the distance from the pivot.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionSpacingReforming {
  /** A change of formation. */
  readonly type: "reforming";

  /**
   * The members, in the order of the first formation's slots.
   *
   * @minItems 1
   */
  readonly members: readonly IAutoMovieMotionSpacingWalker[];

  /** The formation they stand in, with one slot for each member. */
  readonly from: IAutoMovieMotionHumanFormation;

  /** The formation they form, with one slot for each member. */
  readonly to: IAutoMovieMotionHumanFormation;

  /** Who takes which slot, by what way and in what order. */
  readonly rule: IAutoMovieMotionHumanManoeuvre.IRule;

  /** The travel. */
  readonly gait: NonNullable<IAutoMovieMotionHumanManoeuvre["gait"]>;

  /** The film second of the word. */
  readonly start: number;

  /**
   * Seconds between two blocks or ranks that step off in turn.
   *
   * @minimum 0
   */
  readonly interval: number;

  /** The wheel, read by the `arc` way. */
  readonly wheel: IAutoMovieMotionSpacingReforming.IWheel;

  /**
   * How many times the longest straight way's walking time members who steer
   * round one another are given.
   *
   * @minimum 1
   */
  readonly room: number;

  /** The seed of the draws. */
  readonly seed: string;
}

/** Named shapes of {@link IAutoMovieMotionSpacingReforming}. */
export namespace IAutoMovieMotionSpacingReforming {
  /** How a formation turns about its pivot. */
  export interface IWheel {
    /** The still flank of the front rank, or its centre. */
    readonly pivot: NonNullable<IAutoMovieMotionHumanManoeuvre["pivot"]>;

    /**
     * The outward member's longer step.
     *
     * @exclusiveMinimum 0
     */
    readonly outward: number;

    /**
     * The ordinary step, in the same unit as `outward`.
     *
     * @exclusiveMinimum 0
     */
    readonly ordinary: number;
  }
}
