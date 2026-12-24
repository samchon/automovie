import type {
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { TellPose } from "../articulated-rig/TellPose";

/**
 * The world frames of an entity's links at a pose, by the links' places. With
 * `tell` each link stands where it was asked to, and what the rig does not allow
 * of that is told.
 */
export type IPlacedFrames<Link extends string> = (
  pose: IAutoMovieMotionPose<Link>,
  tell?: TellPose,
) => readonly (IAutoMovieRigidTransform | undefined)[];
