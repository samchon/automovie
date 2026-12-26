import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieNumberSum } from "../number/IAutoMovieNumberSum";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";

/** A frame, moved along or about one direction by the law times a factor. */
export interface IAutoMovieStagingAdditionFrame {
  /** The variant. */
  readonly type: "frame";

  /** The frame that moves. */
  readonly frame: IAutoMovieFrameReference;

  /** The frame whose axes state the direction. */
  readonly in: IAutoMovieFrameReference;

  /**
   * Metres in each axis at a law of 1. For a swing that starts with the speed of the
   * frame, the share of that speed in each axis. Absent, none.
   */
  readonly move?: IAutoMovieVector3;

  /**
   * Degrees about each axis at a law of 1. For a swing that starts with the speed of the
   * frame, the share of its turning speed about each axis. Absent, none.
   */
  readonly turn?: IAutoMovieVector3;

  /** Seconds by which it follows the law. Absent, 0. */
  readonly delay?: number | IAutoMovieNumberSum;
}
