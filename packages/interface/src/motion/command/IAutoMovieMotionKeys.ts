import type { IAutoMovieMotionScalarKeys } from "./IAutoMovieMotionScalarKeys";
import type { IAutoMovieMotionJointKeys } from "./IAutoMovieMotionJointKeys";
import type { IAutoMovieMotionPositionKeys } from "./IAutoMovieMotionPositionKeys";
import type { IAutoMovieMotionRotationKeys } from "./IAutoMovieMotionRotationKeys";
import type { IAutoMovieMotionTransformKeys } from "./IAutoMovieMotionTransformKeys";

/** A keys with explicit units and coordinate frames. */
export type IAutoMovieMotionKeys =
  | IAutoMovieMotionScalarKeys
  | IAutoMovieMotionJointKeys
  | IAutoMovieMotionPositionKeys
  | IAutoMovieMotionRotationKeys
  | IAutoMovieMotionTransformKeys;
