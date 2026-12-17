import type { IAutoMovieMotionHumanTrunk } from "../human/body/IAutoMovieMotionHumanTrunk";

/** Lean the trunk toward a heading or a target. */
export interface IAutoMovieMotionHumanPartTrunkLean<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "trunkLean";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanTrunk.ILean<Instant>, "phases">;
}
