import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Release a held prop at the requested speed. */
export interface IAutoMovieMotionHumanPartCustodyLoose<
  Instant extends string = string,
> {
  /** Native operation selected by the declaration. */
  readonly type: "custodyLoose";

  /** Live inputs read when this operation is reached. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.ILoose<Instant>, "phases">;
}
