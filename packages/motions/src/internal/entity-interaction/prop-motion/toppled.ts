import type { IAutoMovieMotionHumanBowling } from "@automovie/interface";
import { readToppled } from "../readToppled";

/**
 * Read the pins a baked delivery leaves down: the bowling score of one ball.
 *
 * A pin is down when its axis leans past the angle at which its centre of
 * mass passes over the rim of its base at the cache's end; one moved but
 * standing is not (USBC). Use {@link pocketed} for balls dropped. Skill and
 * seed change nothing.
 *
 * @param props The placed pins, each upright on its base with +Y along its
 *   axis, and the baked deck.
 * @returns The ids of the pins down, in rack order.
 * @throws {RangeError} For a pin with no hull base below its centre of mass or
 *   one the cache lacks: give the pin its hull and bake it with the deck.
 */
export function toppled(
  props: IAutoMovieMotionHumanBowling.IReadPinfall,
): string[] {
  return readToppled(props);
}
