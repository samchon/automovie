import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieMotionRotationChannel } from "./IAutoMovieMotionRotationChannel";

/** Endpoint pair in the channel’s declared units. */
export interface IAutoMovieMotionRotationKeys {
  /** Quantity of both endpoints. */
  readonly type: "rotation";

  /** Destination channel. */
  readonly channel: IAutoMovieMotionRotationChannel;

  /** Value at the first instant. */
  readonly from: IAutoMovieQuaternion;

  /** Value at the last instant. */
  readonly to: IAutoMovieQuaternion;
}
