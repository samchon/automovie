import type {
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/* The world frames of an entity's links at a pose, by the links' places. */
export type IPlacedFrames<Link extends string> = (
  pose: IAutoMovieMotionPose<Link>,
) => readonly (IAutoMovieRigidTransform | undefined)[];
