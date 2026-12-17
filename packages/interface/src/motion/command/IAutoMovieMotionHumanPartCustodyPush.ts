import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Move a prop through its bound contact handles. */
export interface IAutoMovieMotionHumanPartCustodyPush<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "custodyPush";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IPush<Instant>, "phases">;
}
