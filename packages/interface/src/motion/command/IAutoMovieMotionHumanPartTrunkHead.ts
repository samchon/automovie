import type { IAutoMovieMotionHumanTrunk } from "../human/body/IAutoMovieMotionHumanTrunk";

/** Place the head on the selected contact. */
export interface IAutoMovieMotionHumanPartTrunkHead<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "trunkHead";

  /** Live arguments consumed only after the prerequisites succeed. */
  readonly props: Omit<IAutoMovieMotionHumanTrunk.IHead<Instant>, "phases">;
}
