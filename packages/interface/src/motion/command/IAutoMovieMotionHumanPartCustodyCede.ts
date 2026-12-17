import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Open the hand on a prop that another performer takes. */
export interface IAutoMovieMotionHumanPartCustodyCede<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "custodyCede";

  /** The prop, its taker and the instant the hand opens. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.ICede<Instant>, "phases">;
}
