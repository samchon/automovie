import type { IAutoMovieMotionHumanTarget } from "./IAutoMovieMotionHumanTarget";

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
    | Base
    | INudged
    | IBetween
    | IExplicit
    | ISavedNudged
    | ISavedBetween
    | ISavedExplicit;

  /** A tagged place on any of the three rungs. */
  export type PlaceSource = BaseSource | INudged | IBetween | IExplicit;

  /**
   * A named place: a bare whole-place name, an untagged grid record, or a
   * tagged named or grid place.
   */
  export type Base = IAutoMovieMotionHumanTarget.Name | IGrid | BaseSource;

  /** A tagged named place: a whole-place name or three grid names. */
  export type BaseSource = INamed | IGridPlace;

  /** A whole place by its name. */
  export interface INamed
    extends IWithoutGrid, IWithoutAdjustment, IWithoutExplicit {
    /** Discriminant of the whole-place name. */
    type: "named";

    /** The place's name. */
    name: IAutoMovieMotionHumanTarget.Name;
  }

  /** A place by its three grid names, tagged. */
  export interface IGridPlace extends Omit<IGrid, "type"> {
    /** Discriminant of the grid place. */
    type: "grid";
  }

  /** A place of the air around the performer, by three names. */
  export interface IGrid extends IWithoutAdjustment, IWithoutExplicit {
    /** Absent: the untagged grid record is identified by its three names. */
    type?: never;

    /** Never present: a grid place names no whole place. */
    name?: never;

    /** How high. */
    height: IAutoMovieMotionHumanTargetGrid.Height;

    /** How far to the acting hand's side. */
    lateral: IAutoMovieMotionHumanTargetGrid.Lateral;

    /** How far ahead. */
    distance: IAutoMovieMotionHumanTargetGrid.Distance;

    /** Which way the place faces; back at the performer when absent. */
    facing?: "performer" | "up";
  }

  /**
   * A height of the standing body, read from its measure: the floor, six
   * joints, the crown, and `overhead`, where a raised hand stands.
   */
  export type Height = (readonly [
    "floor",
    "knee",
    "hip",
    "waist",
    "chest",
    "shoulder",
    "neck",
    "eye",
    "crown",
    "overhead",
  ])[number];

  /** How far to the acting hand's side of the midline. */
  export type Lateral = (readonly [
    "centre",
    "inside",
    "shoulder",
    "outside",
  ])[number];

  /** How far ahead of the root's vertical axis. */
  export type Distance = (readonly ["close", "near", "mid", "far"])[number];

  /** A named place with a nudge. */
  export interface INudged extends IWithoutGrid, IWithoutExplicit {
    /** Discriminant of the nudged place. */
    type: "nudged";

    /** Never present: the nudged place is given by `at`. */
    name?: never;

    /** Never present: a nudged place blends no places. */
    between?: never;

    /** Never present: a nudged place has no blend share. */
    share?: never;

    /** The place nudged. */
    at: Base;

    /** The nudge. */
    nudge: IAutoMovieMotionHumanTargetGrid.INudge;
  }

  /** A place a share of the way from one named place to another. */
  export interface IBetween extends IWithoutGrid, IWithoutExplicit {
    /** Discriminant of the place between two places. */
    type: "between";

    /** Never present: the places are given by `between`. */
    name?: never;

    /** Never present: the places are given by `between`. */
    at?: never;

    /** The two places. */
    between: readonly [Base, Base];

    /** How far from the first to the second, in [0, 1]. */
    share: number;

    /** A nudge of the place between; none when absent. */
    nudge?: IAutoMovieMotionHumanTargetGrid.INudge;
  }

  /** A place stated as its share record, with where the shares come from. */
  export interface IExplicit extends IWithoutGrid, IWithoutAdjustment {
    /** Discriminant of the explicit share record. */
    type: "explicit";

    /** Never present: an explicit record names no place. */
    name?: never;

    /** The share record. */
    explicit: IAutoMovieMotionHumanTarget.IDefault;

    /** A citation, or `provisional: <capture case name>`. */
    source: string;
  }

  interface IWithoutGrid {
    height?: never;
    lateral?: never;
    distance?: never;
    facing?: never;
  }

  interface IWithoutAdjustment {
    at?: never;
    between?: never;
    share?: never;
    nudge?: never;
  }

  interface IWithoutExplicit {
    explicit?: never;
    source?: never;
  }

  interface ISavedNudged extends Omit<INudged, "type"> {
    type?: never;
  }

  interface ISavedBetween extends Omit<IBetween, "type"> {
    type?: never;
  }

  interface ISavedExplicit extends Omit<IExplicit, "type"> {
    type?: never;
  }
}
