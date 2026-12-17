import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieMotionTransformChannel } from "./IAutoMovieMotionTransformChannel";

/** One constant value in the channel’s declared units. */
export interface IAutoMovieMotionTransformHold {
  /** Quantity of this value. */
  readonly type: "transform";

  /** Destination channel. */
  readonly channel: IAutoMovieMotionTransformChannel;

  /** Value held throughout the interval. */
  readonly value: IAutoMovieRigidTransform;
}
