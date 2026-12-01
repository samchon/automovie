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
 * share record each resolves to on a body (`place`, the
 * `IAutoMovieMotionHumanTarget.IDefault` that `AutoMovieMotionHumanTarget`'s
 * `fallback` and `resolve` take), and the names a world point falls in
 * (`nearest`).
 */
export namespace IAutoMovieMotionHumanTargetGrid {
  /**
   * A small displacement of a place in the performer's floor frame, each
   * component a share of the arm (upper arm and forearm) within `NUDGE`.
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

  /** Excludes the grid coordinates from a target given another way. */
  export interface IWithoutGrid {
    height?: never;
    lateral?: never;
    distance?: never;
    facing?: never;
  }

  /** Excludes the between, share and nudge fields from a target. */
  export interface IWithoutAdjustment {
    at?: never;
    between?: never;
    share?: never;
    nudge?: never;
  }

  /** Excludes the explicit point from a target given another way. */
  export interface IWithoutExplicit {
    explicit?: never;
    source?: never;
  }
}
