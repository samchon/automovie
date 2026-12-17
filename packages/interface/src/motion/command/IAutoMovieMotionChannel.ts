import type { IAutoMovieMotionJointChannel } from "./IAutoMovieMotionJointChannel";
import type { IAutoMovieMotionPositionChannel } from "./IAutoMovieMotionPositionChannel";
import type { IAutoMovieMotionRotationChannel } from "./IAutoMovieMotionRotationChannel";
import type { IAutoMovieMotionScalarChannel } from "./IAutoMovieMotionScalarChannel";
import type { IAutoMovieMotionTransformChannel } from "./IAutoMovieMotionTransformChannel";

/** A channel with explicit units and coordinate frames. */
export type IAutoMovieMotionChannel =
  | IAutoMovieMotionScalarChannel
  | IAutoMovieMotionJointChannel
  | IAutoMovieMotionPositionChannel
  | IAutoMovieMotionRotationChannel
  | IAutoMovieMotionTransformChannel;
