import type { IAutoMovieMotionHumanFoot } from "../human/foot/IAutoMovieMotionHumanFoot";

/**
 * Bounce the heel about the supported forefoot on a measured or counted rhythm.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartFootBounce<
  Instant extends string = string,
> {
  /** The reached foot action. */
  readonly type: "footBounce";

  /** The paired rate and lift or count and angle, on the composition clock. */
  readonly props:
    | Omit<IAutoMovieMotionHumanFoot.IBounce<Instant>, "phases">
    | Omit<IAutoMovieMotionHumanFoot.IBounceByCount<Instant>, "phases">;
}
