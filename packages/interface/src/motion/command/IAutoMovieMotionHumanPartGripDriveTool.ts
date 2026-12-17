import type { IAutoMovieMotionHumanGrip } from "../human/hand/IAutoMovieMotionHumanGrip";

/** Drive a tool about the axis of a fastener. */
export interface IAutoMovieMotionHumanPartGripDriveTool<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "gripDriveTool";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanGrip.IToolDrive<Instant>, "phases">;
}
