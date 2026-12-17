import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/** Wind up with a held prop, release it on its flight and follow through. */
export interface IAutoMovieMotionHumanPartCustodyToss<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "custodyToss";

  /** The prop, the throwing hands, the flight, the style and the instants. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IToss<Instant>, "phases">;
}
