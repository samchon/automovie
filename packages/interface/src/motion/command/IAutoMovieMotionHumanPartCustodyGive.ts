import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Offer a held prop to the other performer. */
export interface IAutoMovieMotionHumanPartCustodyGive<
  Instant extends string = string,
> {
  /** Bind this operation after the preceding commands have run. */
  readonly type: "custodyGive";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IGive<Instant>, "phases">;
}
