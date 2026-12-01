import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { humanHandShape } from "./humanHandShape";

/*
 * A hand formed into a shape and released: the weight rises over one window
 * and falls over another on the clock's envelope, and the hand is written
 * from the first instant to the last.
 * Parameter clock: The action's clock.
 * Parameter side: The hand.
 * Parameter rise: The instants the shape starts forming and is formed at.
 * Parameter fall: The instants the shape starts releasing and is released at.
 * Parameter asked: The shape.
 * Parameter curl: Extra flexion of the fingers over the shape, degrees; 0 by
 * default.
 * Returns: The primitive.
 */
export function humanHandForm(
  clock: IAutoMovieMotionClock,
  side: AutoMovieHumanSide,
  rise: readonly [string, string],
  fall: readonly [string, string],
  asked: IAutoMovieMotionHumanHand.Shape,
  curl: number = 0,
): IAutoMovieMotionHumanPrimitive {
  return humanHandShape({
    side,
    shape: asked,
    curl,
    from: clock.at(rise[0]),
    to: clock.at(fall[1]),
    weight: (seconds: number): number => clock.envelope(rise, fall, seconds),
  });
}
