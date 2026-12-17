import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Bend a held pole between its planted tip and the top hand. */
export interface IAutoMovieMotionHumanPartCustodyBend<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "custodyBend";

  /** The pole, its plant, the top hand and the interval of the bend. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IBendPole<Instant>, "phases">;
}
