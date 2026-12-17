import type { IAutoMovieMotionHumanGrip } from "../human/hand/IAutoMovieMotionHumanGrip";

/** Close both hands on distinct points of one handle and open them together. */
export interface IAutoMovieMotionHumanPartGripTogether<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "gripTogether";

  /** The handle, each hand's place along it and the instants. */
  readonly props: Omit<IAutoMovieMotionHumanGrip.ITogether<Instant>, "phases">;
}
