import type { AutoMovieHumanHairColor } from "@automovie/interface";

import type { IHumanHairMixture } from "./IHumanHairMixture";

/**
 * Colours whose strands differ: gray hair is white fibres among pigmented ones.
 *
 * Source: the `salt_pepper` pigment of `sample_groom_params` in CharBaby's
 * src/charbaby/hair/procedural_corpus.py at 047e164d (MIT, Copyright (c) 2026
 * charbaby contributors), whose white share is uniform from 0.18 to 0.45 over
 * grooms. `shareHumanWhiteHair` draws it for one person.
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
