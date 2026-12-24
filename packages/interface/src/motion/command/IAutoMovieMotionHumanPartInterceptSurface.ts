import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";

/**
 * Hands that stop the prop and give with it, without keeping it.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartInterceptSurface {
  readonly type: "surface";

  /**
   * The hands.
   *
   * @minItems 1
   */
  readonly sides: readonly AutoMovieHumanSide[];
}
