import type { IAutoMovieMotionScalarHold } from "./IAutoMovieMotionScalarHold";
import type { IAutoMovieMotionJointHold } from "./IAutoMovieMotionJointHold";
import type { IAutoMovieMotionPositionHold } from "./IAutoMovieMotionPositionHold";
import type { IAutoMovieMotionRotationHold } from "./IAutoMovieMotionRotationHold";
import type { IAutoMovieMotionTransformHold } from "./IAutoMovieMotionTransformHold";

/** A hold with explicit units and coordinate frames. */
export type IAutoMovieMotionConstant =
  | IAutoMovieMotionScalarHold
  | IAutoMovieMotionJointHold
  | IAutoMovieMotionPositionHold
  | IAutoMovieMotionRotationHold
  | IAutoMovieMotionTransformHold;
