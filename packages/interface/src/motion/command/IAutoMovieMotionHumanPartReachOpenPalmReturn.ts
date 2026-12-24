import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/**
 * Retract an upright palm from its contact over the admitted interval.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartReachOpenPalmReturn<
  Instant extends string = string,
> {
  /** The reached open-palm action. */
  readonly type: "reachOpenPalmReturn";

  /** Live arguments on the composition clock. */
  readonly props: Omit<IAutoMovieMotionHumanReach.IOpenPalmTarget<Instant>, "phases">;
}
