import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Receive an offered prop at the shared contact instant. */
export interface IAutoMovieMotionHumanPartCustodyReceive<
  Instant extends string = string,
> {
  /** Bind this operation after the preceding commands have run. */
  readonly type: "custodyReceive";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IReceive<Instant>, "phases">;
}
