import type { IAutoMovieMotionHumanTrunk } from "../human/body/IAutoMovieMotionHumanTrunk";

/**
 * Turn the trunk on the bound clock.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartTrunkTurn<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "trunkTurn";

  /** Live arguments consumed only after the prerequisites succeed. */
  readonly props: Omit<IAutoMovieMotionHumanTrunk.ITurn<Instant>, "phases">;
}
