import type { AutoMovieHumanHairColor } from "@automovie/interface";

import type { IHumanHairMixture } from "./IHumanHairMixture";

/**
 * Colours whose strands differ: gray hair is white fibres among pigmented ones.
 *
 * `shareHumanWhiteHair` draws the white share for one person.
 *
 * @reference charbaby src/charbaby/hair/procedural_corpus.py at 047e164d (MIT),
 *   `sample_groom_params`: the white share of `salt_pepper`, uniform from 0.18 to
 *   0.45 over grooms.
 */
export const HUMAN_HAIR_MIXTURES: Readonly<
  Partial<Record<AutoMovieHumanHairColor, IHumanHairMixture>>
> = Object.freeze({
  gray: Object.freeze({
    base: "darkBrown",
    white: "white",
    least: 0.18,
    most: 0.45,
  } as const),
});
