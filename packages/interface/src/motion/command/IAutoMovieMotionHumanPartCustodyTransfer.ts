import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Give a prop another holder at one instant. No body moves for it. */
export interface IAutoMovieMotionHumanPartCustodyTransfer<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "custodyTransfer";

  /** The prop, its new holder and the instant. */
  readonly props: IAutoMovieMotionHumanCustody.ITransfer<Instant>;
}
