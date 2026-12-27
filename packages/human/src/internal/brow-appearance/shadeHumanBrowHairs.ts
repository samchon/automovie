import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanHairColor } from "../hair-material/HumanHairColor";
import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import { blendHumanHair } from "../hair-material/blendHumanHair";
import { humanBrowTint } from "../hair-material/humanBrowTint";
import type { IHumanHairRandom } from "../scalp-hair/IHumanHairRandom";
import { createHumanHairRandom } from "../scalp-hair/createHumanHairRandom";
import { dyeHumanHair } from "../scalp-hair/dyeHumanHair";
import type { IHumanBrowHairs } from "./IHumanBrowHairs";

/**
 * Give every vertex of a brow its hair's shade over the material's colour.
 *
 * A hair is white or pigmented as a whole, and takes a dye at its middle.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): how dark a hair of its
 *   brows is
 *
 * @param hairs Hairs of one brow.
 * @param color Authored colour.
 * @returns Linear red, green and blue of each vertex.
 */
export function shadeHumanBrowHairs(
  hairs: Pick<IHumanBrowHairs, "count" | "shades">,
  color: HumanHairColor,
): number[] {
  const { count, shades }: typeof hairs = hairs;
  const blend: IHumanHairBlend | null = blendHumanHair(color, humanBrowTint);
  const random: IHumanHairRandom = createHumanHairRandom(0x51ed270b);
  const corners: number = count / shades.length;
  return Array.from(shades).flatMap((shade: number): number[] => {
    random.next();
    const dye: AutoMovieVector3Tuple = dyeHumanHair(random.key(), blend, 0.5);
    return Array.from(
      { length: 3 * corners },
      (_: unknown, i: number): number => shade * dye[i % 3]!,
    );
  });
}
