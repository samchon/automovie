import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Alternate throws and catches on an admitted juggling pattern. */
export interface IAutoMovieMotionHumanPartCustodyJuggle<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "custodyJuggle";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IJuggle<Instant>, "phases">;
}
