import type { IAutoMovieMotionHumanEffectorGoal } from "@automovie/interface";

import type { IMotionTermBase } from "./IMotionTermBase";

/**
 * An effector's frame meets a target frame within a declared freedom.
 *
 * TrajOpt's `DynamicCartPoseTermInfo`: `source_frame` is the effector,
 * `target_frame` the target, `target_frame_offset` the offset, and a freed axis
 * has a zero coefficient.
 */
export interface IMotionGoalTerm<
  Instant extends string = string,
> extends IMotionTermBase<Instant> {
  /** Discriminator. */
  readonly type: "goal";

  /** The effector, its target, offset, freedom and tolerance. */
  readonly goal: IAutoMovieMotionHumanEffectorGoal;
}
