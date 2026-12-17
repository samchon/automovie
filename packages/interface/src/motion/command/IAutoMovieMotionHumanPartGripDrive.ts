import type { IAutoMovieMotionHumanGrip } from "../human/hand/IAutoMovieMotionHumanGrip";

/** Maintain the grip while driving an articulation. */
export interface IAutoMovieMotionHumanPartGripDrive<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "gripDrive";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanGrip.IDrive<Instant>, "phases">;
}
