import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanTouchEffector } from "./IAutoMovieMotionHumanTouchEffector";

/**
 * The working point of a tool the hand only mimes, such as the rim of an absent
 * cup or the bowl of an absent spoon.
 *
 * The effector's +Y points along `facing` and its +Z along `along`, so a
 * `contact` goal turns the mimed tool to the target as a real one would be. Use
 * the `hand` effector for a bare surface and `held` for a real prop.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanEffectorImplied
  extends Pick<
    IAutoMovieMotionHumanTouchEffector.IEffector,
    "surface" | "tool" | "facing" | "along"
  > {
  /** The variant's tag. */
  type: "implied";

  /** The miming hand. */
  side: AutoMovieHumanSide;
}
