import type {
  IAutoMovieMotionHumanBilliards,
  IAutoMovieMotionHumanPrecisionDeck,
} from "@automovie/interface";

import { readPocketed } from "../readPocketed";

/**
 * Read the balls a baked shot drops into a pocket or a cup.
 *
 * @throws {RangeError} For a ball with no sphere, no mouth, or a ball the cache
 *   lacks: give the sphere, a mouth, or bake the ball with the deck.
 */
export function pocketed(
  props: IAutoMovieMotionHumanBilliards.IReadPocketed,
): IAutoMovieMotionHumanPrecisionDeck.IPocketed[] {
  return readPocketed(props);
}
