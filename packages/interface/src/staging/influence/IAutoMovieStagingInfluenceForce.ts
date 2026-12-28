import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";
import type { IAutoMovieStagingVector3 } from "../term/IAutoMovieStagingVector3";

/** A force and a moment at one frame. */
export interface IAutoMovieStagingInfluenceForce {
  /** The variant. */
  readonly type: "force";

  /** Where it acts. */
  readonly at: IAutoMovieFrameReference;

  /** The frame whose axes state it. */
  readonly in: IAutoMovieFrameReference;

  /** Newtons at a size of 1. */
  readonly force: IAutoMovieStagingVector3;

  /** Newton metres at a size of 1. Absent, none. */
  readonly moment?: IAutoMovieStagingVector3;

  /** Its size over time. Absent, 1. */
  readonly size?: IAutoMovieStagingScalar;
}
