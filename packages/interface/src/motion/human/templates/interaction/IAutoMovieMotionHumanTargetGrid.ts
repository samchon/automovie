import type { AutoMovieMotionHumanTargetGridBase } from "./AutoMovieMotionHumanTargetGridBase";
import type { IAutoMovieMotionHumanTargetGridBaseSource } from "./IAutoMovieMotionHumanTargetGridBaseSource";
import type { IAutoMovieMotionHumanTargetGridBetween } from "./IAutoMovieMotionHumanTargetGridBetween";
import type { IAutoMovieMotionHumanTargetGridExplicit } from "./IAutoMovieMotionHumanTargetGridExplicit";
import type { IAutoMovieMotionHumanTargetGridNudged } from "./IAutoMovieMotionHumanTargetGridNudged";
import type { IAutoMovieMotionHumanTargetGridSavedBetween } from "./IAutoMovieMotionHumanTargetGridSavedBetween";
import type { IAutoMovieMotionHumanTargetGridSavedExplicit } from "./IAutoMovieMotionHumanTargetGridSavedExplicit";
import type { IAutoMovieMotionHumanTargetGridSavedNudged } from "./IAutoMovieMotionHumanTargetGridSavedNudged";

/**
 * The places of the air around a performer by name: the heights, lateral
 * offsets and distances a law states a hand's place with, the three rungs of a
 * place (a name, a nudged or in-between name, an explicit share record), the
 * share record each resolves to on a body (an
 * `IAutoMovieMotionHumanTarget.IDefault`), and the names a world point falls
 * in.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanTargetGrid {
  /**
   * A small displacement of a place in the performer's floor frame, each
   * component a share of the arm (upper arm and forearm), at most 0.25 either
   * way (provisional); a larger one is refused with the neighbouring name to
   * use instead.
   */
  export interface INudge {
    /**
     * Toward the acting hand's side; negative is toward the midline and across
     * it; 0 when absent.
     */
    out?: number;

    /** Upward; 0 when absent. */
    up?: number;

    /** Forward; 0 when absent. */
    forward?: number;
  }

  /**
   * A place of the air on one of three rungs: a name (a whole place or three
   * grid names), a name with a nudge or a share between two names, or an
   * explicit share record with its source.
   */
  export type Place =
    | AutoMovieMotionHumanTargetGridBase
    | IAutoMovieMotionHumanTargetGridNudged
    | IAutoMovieMotionHumanTargetGridBetween
    | IAutoMovieMotionHumanTargetGridExplicit
    | IAutoMovieMotionHumanTargetGridSavedNudged
    | IAutoMovieMotionHumanTargetGridSavedBetween
    | IAutoMovieMotionHumanTargetGridSavedExplicit;

  /** A tagged place on any of the three rungs. */
  export type IPlaceSource =
    | IAutoMovieMotionHumanTargetGridBaseSource
    | IAutoMovieMotionHumanTargetGridNudged
    | IAutoMovieMotionHumanTargetGridBetween
    | IAutoMovieMotionHumanTargetGridExplicit;

  /**
   * A height of the standing body, read from its measure: the floor, six
   * joints, the crown, and `overhead`, where a raised hand stands.
   */
  export type Height =
    | "floor"
    | "knee"
    | "hip"
    | "waist"
    | "chest"
    | "shoulder"
    | "neck"
    | "eye"
    | "crown"
    | "overhead";

  /** How far to the acting hand's side of the midline. */
  export type Lateral = "centre" | "inside" | "shoulder" | "outside";

  /** How far ahead of the root's vertical axis. */
  export type Distance = "close" | "near" | "mid" | "far";

  /** Excludes `height`, `lateral`, `distance` and `facing`. */
  export interface IWithoutGrid {
    /** Absent without a grid. */
    height?: never;
    /** Absent without a grid. */
    lateral?: never;
    /** Absent without a grid. */
    distance?: never;
    /** Absent without a grid. */
    facing?: never;
  }

  /** Excludes `at`, `between`, `share` and `nudge`. */
  export interface IWithoutAdjustment {
    /** Absent without an adjustment. */
    at?: never;
    /** Absent without an adjustment. */
    between?: never;
    /** Absent without an adjustment. */
    share?: never;
    /** Absent without an adjustment. */
    nudge?: never;
  }

  /** Excludes `explicit` and `source`. */
  export interface IWithoutExplicit {
    /** Absent without an explicit target. */
    explicit?: never;
    /** Absent without an explicit target. */
    source?: never;
  }
}
