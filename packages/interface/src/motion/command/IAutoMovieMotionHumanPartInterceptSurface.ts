import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";

/** Hands that stop the prop and give with it, without keeping it. */
export interface IAutoMovieMotionHumanPartInterceptSurface {
  readonly type: "surface";

  /**
   * The hands.
   *
   * @minItems 1
   */
  readonly sides: readonly AutoMovieHumanSide[];
}
