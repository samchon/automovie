import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Hand a prop no one holds over to another prop's contact. */
export interface IAutoMovieMotionHumanPartCustodyMount<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "custodyMount";

  /** The prop, its new carrier and the instant the carrier takes it. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IMount<Instant>, "phases">;
}
