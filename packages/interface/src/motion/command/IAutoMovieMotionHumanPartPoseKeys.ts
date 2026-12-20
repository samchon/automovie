import type { IAutoMovieMotionHumanPose } from "../human/posture/IAutoMovieMotionHumanPose";
import type { IAutoMovieMotionHumanPartLimb } from "./IAutoMovieMotionHumanPartLimb";

/** Prepare keyed joint channels on the enclosing clock. */
export interface IAutoMovieMotionHumanPartPoseKeys<
  Instant extends string = string,
> {
  /** Bind the native poseKeys operation after timing succeeds. */
  readonly type: "poseKeys";

  /** Supply the clock from the enclosing action. */
  readonly props: Omit<IAutoMovieMotionHumanPose.IKeys<Instant>, "phases" | "keys"> & {
    readonly keys: readonly (Omit<IAutoMovieMotionHumanPose.IKey<Instant>, "posture"> & {
      readonly posture: IAutoMovieMotionHumanPartLimb.IPosture;
    })[];
  };
}
