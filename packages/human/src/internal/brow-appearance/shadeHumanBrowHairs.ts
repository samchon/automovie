import type {
  AutoMovieHumanHairColor,
  IAutoMovieColor,
} from "@automovie/interface";

import { HUMAN_HAIR_MIXTURES } from "../hair-material/HUMAN_HAIR_MIXTURES";
import type { IHumanHairMixture } from "../hair-material/IHumanHairMixture";
import { humanBrowTint } from "../hair-material/humanBrowTint";
import { shareHumanWhiteHair } from "../hair-material/shareHumanWhiteHair";
import type { IHumanHairRandom } from "../scalp-hair/IHumanHairRandom";
import { createHumanHairRandom } from "../scalp-hair/createHumanHairRandom";
import type { IHumanBrowHairs } from "./IHumanBrowHairs";

/**
 * Give every vertex of a brow its hair's shade over the material's colour.
 *
 * In a mixture each hair is white or pigmented as a whole.
 *
 * @reference Humanoit src/portrait/brows.js at ab8ca9cf (MIT), `browWarp`: how dark a
 *   hair is.
 *
 * @param hairs Hairs of one brow.
 * @param color Authored colour.
 * @param seed Appearance seed that draws the white share.
 * @returns Linear red, green and blue of each vertex.
 */
export function shadeHumanBrowHairs(
  hairs: Pick<IHumanBrowHairs, "count" | "shades">,
  color: AutoMovieHumanHairColor,
  seed: number,
): number[] {
  const { count, shades }: typeof hairs = hairs;
  const mixture: IHumanHairMixture | undefined = HUMAN_HAIR_MIXTURES[color];
  const white: IAutoMovieColor = humanBrowTint(mixture?.white ?? color);
  const base: IAutoMovieColor = humanBrowTint(mixture?.base ?? color);
  const share: number = mixture === undefined
    ? 1
    : shareHumanWhiteHair(mixture, seed);
  const random: IHumanHairRandom = createHumanHairRandom(0x51ed270b);
  const corners: number = count / shades.length;
  const colors: number[] = new Array<number>(3 * count);
  let at: number = 0;
  for (const shade of shades) {
    const dyed: boolean = random.next() >= share;
    for (let corner: number = 0; corner < corners; ++corner) {
      colors[at++] = shade * (dyed ? base.r / white.r : 1);
      colors[at++] = shade * (dyed ? base.g / white.g : 1);
      colors[at++] = shade * (dyed ? base.b / white.b : 1);
    }
  }
  return colors;
}
