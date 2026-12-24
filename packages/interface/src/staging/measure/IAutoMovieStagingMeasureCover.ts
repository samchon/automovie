import type { IAutoMovieFrameBody } from "../term/IAutoMovieFrameBody";

/** Share of one site's surface that lies on another one, from 0 to 1. */
export interface IAutoMovieStagingMeasureCover {
  /** The variant. */
  readonly type: "cover";

  /** The site whose surface counts. */
  readonly of: IAutoMovieFrameBody;

  /** The site it lies on. */
  readonly on: IAutoMovieFrameBody;
}
