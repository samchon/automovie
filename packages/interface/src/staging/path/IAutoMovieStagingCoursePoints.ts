import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieFrameOffset } from "../term/IAutoMovieFrameOffset";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";
import type { IAutoMovieStagingVector3 } from "../term/IAutoMovieStagingVector3";
import type { IAutoMovieStagingAttitude } from "./IAutoMovieStagingAttitude";

/** A frame through points in any frame, joined with continuous curvature. */
export interface IAutoMovieStagingCoursePoints {
  /** The variant. */
  readonly type: "points";

  /** The frame that moves. */
  readonly frame: IAutoMovieFrameReference;

  /** The frame in which the points are stated. It may itself move. */
  readonly in: IAutoMovieFrameReference;

  /**
   * The points in order.
   *
   * A point at the moment and the place of an earlier one is that same point, as long as it
   * states no velocity and no rest that the earlier one lacks. Of two others at one moment
   * the first listed one counts, and a finding tells the conflict.
   *
   * @minItems 1
   */
  readonly points: readonly IAutoMovieStagingCoursePoints.IPoint[];

  /** The attitude on the way. */
  readonly attitude: IAutoMovieStagingAttitude;

  /**
   * Metres by which the way may round a stated point. Absent, it passes through
   * each one. The report states the greatest distance.
   *
   * @minimum 0
   */
  readonly round?: IAutoMovieStagingNumber;
}
export namespace IAutoMovieStagingCoursePoints {
  /** One point of the way. */
  export interface IPoint {
    /** Its place, metres. */
    readonly place: IAutoMovieVector3;

    /** Added to `place`, for lengths that depend on a body. Absent, nothing. */
    readonly shift?: IAutoMovieFrameOffset.IShift;

    /**
     * When it is passed. Only read by a keyed pace, which needs the last one. Two
     * neighbours at one place with two moments say that the frame stands there from
     * one to the other.
     */
    readonly at?: IAutoMovieInstantReference;

    /**
     * Velocity there, metres per second in the axes of `in`. Absent, it follows
     * from the neighbouring points.
     */
    readonly velocity?: IAutoMovieStagingVector3;

    /**
     * Place and velocity just before this keyed moment, in metres and metres per
     * second in the axes of `in`. The ordinary fields apply from the moment on.
     * Absent, the way joins continuously here.
     */
    readonly incoming?: {
      readonly place: IAutoMovieVector3;
      readonly velocity: IAutoMovieVector3;
    };

    /** Whether the way may have a corner here, at which the motion rests. */
    readonly corner?: boolean;
  }
}
