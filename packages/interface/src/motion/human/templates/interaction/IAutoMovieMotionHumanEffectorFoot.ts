import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/** A foot point. */
export interface IAutoMovieMotionHumanEffectorFoot {
  /** The variant's tag. */
  type: "foot";
  /** The foot. */
  side: AutoMovieHumanSide;
  /**
   * The point that bears or strikes: the ball, the heel, the whole sole, the
   * toe tip, or the instep on top of the foot, as a kick drives with the
   * laces; the sole when absent.
   */
  point?: "ball" | "heel" | "sole" | "toe" | "instep";
}
