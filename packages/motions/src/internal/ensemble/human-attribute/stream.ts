import { AutoMovieEngineRandom } from "@automovie/engine";
import type { IAutoMovieRandom } from "@automovie/interface";

/**
 * The stream of one member's quantity: keyed by the chain seed, the ensemble,
 * the member's index and the quantity's name.
 *
 * @param seed The chain seed.
 * @param ensemble The ensemble's id.
 * @param index The member's index.
 * @param name The quantity drawn: an attribute, `proficiency`, `body`,
 * `role`, or a name a caller keys its own draw by.
 * @returns The stream.
 */
export function stream(
  seed: string,
  ensemble: string,
  index: number,
  name: string,
): IAutoMovieRandom {
  return AutoMovieEngineRandom.createRandom(
    AutoMovieEngineRandom.deriveSeed(
      seed,
      "ensemble",
      ensemble,
      String(index),
      name,
    ),
  );
}
