import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";

/** A foot point. */
export interface IAutoMovieMotionHumanEffectorFoot {
  /** The variant's tag. */
  type: "foot";
  /** The foot. */
  side: AutoMovieHumanSide;
  /**
   * The point that bears: the ball, the heel, the whole sole or the toe
   * tip; the sole when absent.
   */
  point?: "ball" | "heel" | "sole" | "toe";
}
