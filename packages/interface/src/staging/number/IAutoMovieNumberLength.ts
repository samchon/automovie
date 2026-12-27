import type { IAutoMovieFrameBody } from "../term/IAutoMovieFrameBody";
import type { IAutoMovieStagingNumber } from "./IAutoMovieStagingNumber";

/** A multiple of the distance between two frames of one body at rest, metres. */
export interface IAutoMovieNumberLength {
  /** The variant. */
  readonly type: "length";

  /** One frame. */
  readonly from: IAutoMovieFrameBody;

  /** The other frame of the same body. */
  readonly to: IAutoMovieFrameBody;

  /**
   * The dimensionless factor, stated outright or by a staging number such as
   * a sum, table or draw. When `share` has no value, the length has no value
   * and reports that finding.
   */
  readonly share: IAutoMovieStagingNumber;
}
