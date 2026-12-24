import type {
  AutoMovieHumanHairColor,
  IAutoMovieColor,
} from "@automovie/interface";

import { HUMAN_HAIR_MIXTURES } from "./HUMAN_HAIR_MIXTURES";
import type { IHumanHairBlend } from "./IHumanHairBlend";
import type { IHumanHairMixture } from "./IHumanHairMixture";
import { humanHairTint } from "./humanHairTint";
import { shareHumanWhiteHair } from "./shareHumanWhiteHair";

/**
 * Read how one person's strands differ in a mixture, null for a single colour.
 *
 * @param color Hair colour.
 * @param seed Appearance seed that draws the white share.
 */
export function blendHumanHair(
  color: AutoMovieHumanHairColor,
  seed: number,
): IHumanHairBlend | null {
  const mixture: IHumanHairMixture | undefined = HUMAN_HAIR_MIXTURES[color];
  if (mixture === undefined) return null;
  const base: IAutoMovieColor = humanHairTint(mixture.base);
  const white: IAutoMovieColor = humanHairTint(mixture.white);
  return {
    share: shareHumanWhiteHair(mixture, seed),
    pigment: [base.r / white.r, base.g / white.g, base.b / white.b],
  };
}
