import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionMovement } from "./IAutoMovieMotionMovement";

/** A body leaving a site of a moving entity. */
export interface IAutoMovieMotionDeparture {
  /** The movement whose last body holds it until it leaves. */
  readonly source: IAutoMovieMotionMovement;

  /** The site it leaves from. */
  readonly site: string;

  /** The source's cue at which it leaves, or the film second. */
  readonly at: string | number;

  /**
   * Metres per second along the site's +Y, out of a muzzle. Absent to leave
   * with the site's own velocity.
   */
  readonly speed?: number;

  /** A world point its free flight passes through in place of `speed`. */
  readonly through?: IAutoMovieMotionDeparture.IThrough;
}

/** Aims of {@link IAutoMovieMotionDeparture}. */
export namespace IAutoMovieMotionDeparture {
  /** A ballistic arc through a point. */
  export interface IThrough {
    /** World metres. */
    readonly point: IAutoMovieVector3;

    /**
     * The launch elevation above level, degrees. Absent, the flight leaves in
     * the direction of the site's own velocity.
     */
    readonly elevation?: number;
  }
}
