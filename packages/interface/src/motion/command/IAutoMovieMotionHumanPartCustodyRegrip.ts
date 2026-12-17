import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Change a held grip while maintaining the declared support. */
export interface IAutoMovieMotionHumanPartCustodyRegrip<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "custodyRegrip";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IRegrip<Instant>, "phases">;
}
