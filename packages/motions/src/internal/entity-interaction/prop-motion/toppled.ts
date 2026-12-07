import type { IAutoMovieMotionHumanBowling } from "@automovie/interface";

import { readToppled } from "../readToppled";

/**
 * Read the pins a baked delivery leaves down: the bowling score of one ball.
 *
 * @throws {RangeError} For a pin with no hull base below its centre of mass or
 *   one the cache lacks: give the pin its hull and bake it with the deck.
 */
export function toppled(
  props: IAutoMovieMotionHumanBowling.IReadPinfall,
): string[] {
  return readToppled(props);
}
