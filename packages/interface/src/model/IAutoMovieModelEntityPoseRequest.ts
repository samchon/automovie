import type { IAutoMovieMotionPose } from "../motion/schedule/IAutoMovieMotionPose";

/** Apply link rotations and travel to the retained model at one motion instant. */
export interface IAutoMovieModelEntityPoseRequest {
  readonly type: "entityPose";
  /** Resolve omitted links from rest and coupling. Refuse unknown or incompatible links. */
  readonly pose: IAutoMovieMotionPose;
}
