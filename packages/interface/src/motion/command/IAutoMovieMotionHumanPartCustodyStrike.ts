import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Strike the staged object at the selected contact. */
export interface IAutoMovieMotionHumanPartCustodyStrike<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "custodyStrike";

  /** Live arguments consumed only after the prerequisites succeed. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IStrike<Instant>, "phases">;
}
