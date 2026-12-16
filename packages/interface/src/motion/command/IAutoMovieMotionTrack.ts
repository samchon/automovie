import type { IAutoMovieMotionScalarTrack } from "./IAutoMovieMotionScalarTrack";
import type { IAutoMovieMotionJointTrack } from "./IAutoMovieMotionJointTrack";
import type { IAutoMovieMotionPositionTrack } from "./IAutoMovieMotionPositionTrack";
import type { IAutoMovieMotionRotationTrack } from "./IAutoMovieMotionRotationTrack";
import type { IAutoMovieMotionTransformTrack } from "./IAutoMovieMotionTransformTrack";

/** A track with explicit units and coordinate frames. */
export type IAutoMovieMotionTrack =
  | IAutoMovieMotionScalarTrack
  | IAutoMovieMotionJointTrack
  | IAutoMovieMotionPositionTrack
  | IAutoMovieMotionRotationTrack
  | IAutoMovieMotionTransformTrack;
