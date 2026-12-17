import type { IAutoMovieMotionHumanPose } from "../human/posture/IAutoMovieMotionHumanPose";

/** Carry the root through rigid placements without keeping a plant. */
export interface IAutoMovieMotionHumanPartRootKeys<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "rootKeys";

  /** The placements and the frame they are stated in. */
  readonly props: Omit<IAutoMovieMotionHumanPose.IRoot<Instant>, "phases">;
}
