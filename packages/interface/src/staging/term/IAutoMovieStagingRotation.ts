import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";

/**
 * A fixed orientation declared in local axes.
 *
 * The frame starts aligned as requested, turns about its successive local axes
 * in the given order, then applies the unit quaternion `x`, `y`, `z`, `w`.
 * With neither option it has the quaternion's orientation alone.
 */
export interface IAutoMovieStagingRotation extends IAutoMovieQuaternion {
  /** Initial axes. Absent, those of the enclosing frame. */
  readonly align?: IAutoMovieStagingRotation.IAlignment;

  /** Successive local turns. Absent, none. */
  readonly turns?: readonly IAutoMovieStagingRotation.ITurn[];
}
export namespace IAutoMovieStagingRotation {
  /** Directions given in the enclosing frame. Their lengths do not matter. */
  export interface IAlignment {
    /** Direction of local `+Z`. A zero vector leaves the initial axes unchanged and is reported. */
    readonly ahead: IAutoMovieVector3;

    /**
     * Direction nearest to local `+Y`, independent of `ahead`. When absent,
     * take the shortest turn from `+Z` to `ahead`. A zero or parallel direction
     * is reported and left out.
     */
    readonly up?: IAutoMovieVector3;

    /** Negate this component of both directions before aligning. Absent, none. */
    readonly reflect?: "x" | "y" | "z";
  }

  /** A right-handed rotation in the frame reached so far. */
  export interface ITurn {
    /** Local axis. */
    readonly axis: "x" | "y" | "z";

    /** Signed angle in degrees. */
    readonly degrees: IAutoMovieStagingNumber;
  }
}
