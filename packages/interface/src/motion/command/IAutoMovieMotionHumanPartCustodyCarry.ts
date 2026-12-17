import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Keep a prop in the hand over a named interval. */
export interface IAutoMovieMotionHumanPartCustodyCarry<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "custodyCarry";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.ICarry<Instant>, "phases">;
}
