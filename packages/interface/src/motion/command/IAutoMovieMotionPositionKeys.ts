import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionPositionChannel } from "./IAutoMovieMotionPositionChannel";

/** Endpoint pair in the channel’s declared units. */
export interface IAutoMovieMotionPositionKeys {
  /** Quantity of both endpoints. */
  readonly type: "position";

  /** Destination channel. */
  readonly channel: IAutoMovieMotionPositionChannel;

  /** Value at the first instant. */
  readonly from: IAutoMovieVector3;

  /** Value at the last instant. */
  readonly to: IAutoMovieVector3;
}
