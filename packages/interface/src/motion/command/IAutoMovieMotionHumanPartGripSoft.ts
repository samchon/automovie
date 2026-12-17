import type { IAutoMovieMotionHumanGrip } from "../human/hand/IAutoMovieMotionHumanGrip";

/** Gather a soft prop in the fingers wherever another part brings the hand. */
export interface IAutoMovieMotionHumanPartGripSoft<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "gripSoft";

  /** The hand, the soft prop, the held particle and the instants. */
  readonly props: Omit<IAutoMovieMotionHumanGrip.ISoft<Instant>, "phases">;
}
