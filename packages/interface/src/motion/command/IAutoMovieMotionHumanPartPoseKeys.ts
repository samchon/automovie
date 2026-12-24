import type { IAutoMovieMotionHumanPose } from "../human/posture/IAutoMovieMotionHumanPose";
import type { IAutoMovieMotionHumanPartLimb } from "./IAutoMovieMotionHumanPartLimb";

/**
 * Prepare keyed joint channels on the enclosing clock.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartPoseKeys<
  Instant extends string = string,
> {
  /** Bind the native poseKeys operation after timing succeeds. */
  readonly type: "poseKeys";

  /** Supply the clock from the enclosing action. */
  readonly props: IAutoMovieMotionHumanPartPoseKeys.IProps<Instant>;
}

export namespace IAutoMovieMotionHumanPartPoseKeys {
  export interface IProps<
    Instant extends string,
  > extends Omit<IAutoMovieMotionHumanPose.IKeys<Instant>, "phases" | "keys"> {
    readonly keys: readonly IAutoMovieMotionHumanPartPoseKeys.IKey<Instant>[];
  }

  export interface IKey<
    Instant extends string,
  > extends Omit<IAutoMovieMotionHumanPose.IKey<Instant>, "posture"> {
    readonly posture: IAutoMovieMotionHumanPartLimb.IPosture;
  }
}
