import type { IAutoMovieMotionHumanTrunk } from "../human/body/IAutoMovieMotionHumanTrunk";

/**
 * Lean the trunk toward a heading or a target.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartTrunkLean<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "trunkLean";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanTrunk.ILean<Instant>, "phases">;
}
