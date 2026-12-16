import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieMotionTransformChannel } from "./IAutoMovieMotionTransformChannel";

/** Endpoint pair in the channel’s declared units. */
export interface IAutoMovieMotionTransformKeys {
  /** Quantity of both endpoints. */
  readonly type: "transform";

  /** Destination channel. */
  readonly channel: IAutoMovieMotionTransformChannel;

  /** Value at the first instant. */
  readonly from: IAutoMovieRigidTransform;

  /** Value at the last instant. */
  readonly to: IAutoMovieRigidTransform;
}
