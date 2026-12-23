import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";
import type { IAutoMovieMotionHumanPlaceOverHead } from "../human/templates/interaction/IAutoMovieMotionHumanPlaceOverHead";

/**
 * Place or remove a shell, or lower a neck loop onto another performer.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartReachOverHead<
  Instant extends string = string,
> {
  /** Bind the native operation on the reached action. */
  readonly type: "reachOverHead";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props:
    | Omit<IAutoMovieMotionHumanReach.IOverHead<Instant>, "phases">
    | Omit<IAutoMovieMotionHumanPlaceOverHead.IReach<Instant>, "phases">;
}
