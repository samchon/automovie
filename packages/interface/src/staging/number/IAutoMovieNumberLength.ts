import type { IAutoMovieFrameBody } from "../term/IAutoMovieFrameBody";
import type { IAutoMovieNumberSum } from "./IAutoMovieNumberSum";

/** A multiple of the distance between two frames of one body at rest, metres. */
export interface IAutoMovieNumberLength {
  /** The variant. */
  readonly type: "length";

  /** One frame. */
  readonly from: IAutoMovieFrameBody;

  /** The other frame of the same body. */
  readonly to: IAutoMovieFrameBody;

  /** The factor. */
  readonly share: number | IAutoMovieNumberSum;
}
