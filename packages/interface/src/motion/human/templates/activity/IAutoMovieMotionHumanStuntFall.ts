import type { IAutoMovieMotionHumanStuntFallHigh } from "./IAutoMovieMotionHumanStuntFallHigh";
import type { IAutoMovieMotionHumanStuntFallStairs } from "./IAutoMovieMotionHumanStuntFallStairs";

/**
 * Staged stunt falls: tumbling down a staircase over its treads, or the
 * controlled seat slide, and a high fall from a ledge onto a pad or the ground.
 *
 * A tumble reads the named stair prop's steps and slides down them on the back
 * and sides with Coulomb friction, each contact on a tread's nosing, ending
 * lying on the floor below; a flight too short for a tumble is refused, and the
 * seat slide needs only one step. A high fall leaves the ledge, flies
 * ballistically turning to lie flat on its back, and lands on the named pad's
 * top, which yields, or on the ground in a collapse; a pad the flight does not
 * reach is refused. A descender slows the descent to its final speed instead.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanStuntFall {
  /**
   * How a high fall leaves the ledge: a step off forward, a tip backward or a
   * throw outward.
   */
  export type Exit = "step" | "tip" | "thrown";

  /** Parameters: a stair fall or a high fall. */
  export type IParams =
    | IAutoMovieMotionHumanStuntFallStairs
    | IAutoMovieMotionHumanStuntFallHigh;
}
