import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieStagingVector3 } from "../term/IAutoMovieStagingVector3";

/** A push that changes speed at one moment. */
export interface IAutoMovieStagingInfluenceImpulse {
  /** The variant. */
  readonly type: "impulse";

  /** Where it acts. */
  readonly at: IAutoMovieFrameReference;

  /** The frame whose axes state it. */
  readonly in: IAutoMovieFrameReference;

  /** Newton seconds. */
  readonly impulse: IAutoMovieStagingVector3;

  /** Newton metre seconds. Absent, none. */
  readonly moment?: IAutoMovieStagingVector3;
}
