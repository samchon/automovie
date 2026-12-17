import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/** Pass a body part through a garment opening. */
export interface IAutoMovieMotionHumanPartReachThread<
  Instant extends string = string,
> {
  /** Bind this operation on its reached action. */
  readonly type: "reachThread";

  /** Live arguments on the shared action clock. */
  readonly props: Omit<IAutoMovieMotionHumanReach.IThread<Instant>, "phases">;
}
