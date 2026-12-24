import { AutoMovieGeometryRandom } from "@automovie/geometry";

import type { IHumanHairMixture } from "./IHumanHairMixture";

/**
 * Draw the chance that one person's strand is white, uniform over the range of
 * a mixture.
 *
 * @reference charbaby src/charbaby/hair/procedural_corpus.py at 047e164d (MIT),
 *   `sample_groom_params`: `white_frac`, drawn for each groom.
 *
 * @param mixture Colours and range of the share.
 * @param seed Authored appearance seed of the person.
 */
export function shareHumanWhiteHair(
  mixture: Pick<IHumanHairMixture, "least" | "most">,
  seed: number,
): number {
  const { least, most }: typeof mixture = mixture;
  return least + (most - least) * AutoMovieGeometryRandom.createRandom(
    AutoMovieGeometryRandom.deriveSeed(String(seed), "hair.white"),
  ).float(0);
}
