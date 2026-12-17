import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Take a prop out of another performer's hand. */
export interface IAutoMovieMotionHumanPartCustodySeize<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "custodySeize";

  /** The prop, its holder, the taking hand and the instant it closes. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.ISeize<Instant>, "phases">;
}
