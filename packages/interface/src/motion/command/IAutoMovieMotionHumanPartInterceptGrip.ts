import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";

/**
 * One hand that closes on the prop's grip and keeps it.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartInterceptGrip {
  readonly type: "grip";

  /** The hand; the one that meets the prop first when absent. */
  readonly side?: AutoMovieHumanSide;
}
