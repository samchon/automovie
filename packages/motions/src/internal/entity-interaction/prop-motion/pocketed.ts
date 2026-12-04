import type {
  IAutoMovieMotionHumanBilliards,
  IAutoMovieMotionHumanPrecisionDeck,
} from "@automovie/interface";
import { readPocketed } from "../readPocketed";

/**
 * Read the balls a baked shot drops into a pocket or a cup.
 *
 * A ball is credited at the first cache frame where the whole of it is below
 * the bed, to the mouth whose reach holds it then; one that falls elsewhere
 * left the table and is not credited. Use {@link toppled} for pins. Skill and
 * seed change nothing.
 *
 * @param props The balls, each one rigid sphere about its centre of mass, the
 *   mouths at bed height and the baked shot.
 * @returns The pocketed balls in the order they drop; empty when none does.
 * @throws {RangeError} For a ball with no sphere, no mouth, or a ball the cache
 *   lacks: give the sphere, a mouth, or bake the ball with the deck.
 */
export function pocketed(
  props: IAutoMovieMotionHumanBilliards.IReadPocketed,
): IAutoMovieMotionHumanPrecisionDeck.IPocketed[] {
  return readPocketed(props);
}
