import type { IAutoMovieMotionFrameTargetProportional } from "../frame/IAutoMovieMotionFrameTargetProportional";

/** A ball about the goal point. */
export interface IAutoMovieMotionGoalBall {
  /** The variant's tag. */
  type: "ball";
  /** Its radius, metres. A length in body measures fits every performer. */
  radius: number | IAutoMovieMotionFrameTargetProportional.ILength;
}
