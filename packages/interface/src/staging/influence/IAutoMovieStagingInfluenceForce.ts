import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";

/** A force and a moment at one frame. */
export interface IAutoMovieStagingInfluenceForce {
  /** The variant. */
  readonly type: "force";

  /** Where it acts. */
  readonly at: IAutoMovieFrameReference;

  /** The frame whose axes state it. */
  readonly in: IAutoMovieFrameReference;

  /** Newtons at a size of 1. */
  readonly force: IAutoMovieVector3;

  /** Newton metres at a size of 1. Absent, none. */
  readonly moment?: IAutoMovieVector3;

  /** Its size over time. Absent, 1. */
  readonly size?: IAutoMovieStagingScalar;
}
