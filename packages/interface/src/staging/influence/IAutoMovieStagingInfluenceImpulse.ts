import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";

/** A push that changes speed at one moment. */
export interface IAutoMovieStagingInfluenceImpulse {
  /** The variant. */
  readonly type: "impulse";

  /** Where it acts. */
  readonly at: IAutoMovieFrameReference;

  /** The frame whose axes state it. */
  readonly in: IAutoMovieFrameReference;

  /** Newton seconds. */
  readonly impulse: IAutoMovieVector3;

  /** Newton metre seconds. Absent, none. */
  readonly moment?: IAutoMovieVector3;
}
