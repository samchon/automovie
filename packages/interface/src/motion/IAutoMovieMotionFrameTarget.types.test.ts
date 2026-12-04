import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetRoot,
  IAutoMovieMotionFrameTargetWorn,
} from "../index";

type FrameTarget<Target extends IAutoMovieMotionFrameTarget> = Target;
type EntityTarget<Target extends IAutoMovieMotionFrameTarget.IEntity> = Target;

export type AcceptsRoot = EntityTarget<IAutoMovieMotionFrameTargetRoot>;
export type AcceptsOffsetFromRoot = EntityTarget<
  IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetRoot>
>;

export type AcceptsWorn = FrameTarget<IAutoMovieMotionFrameTargetWorn>;
// @ts-expect-error A worn target requires a human owner.
export type RejectsWorn = EntityTarget<IAutoMovieMotionFrameTargetWorn>;
export type RejectsOffsetFromWorn = EntityTarget<
  // @ts-expect-error An offset inherits the owner requirement of its target.
  IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetWorn>
>;
