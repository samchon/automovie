import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { HumanHairColor } from "./HumanHairColor";
import type { IHumanHairPigment } from "./IHumanHairPigment";
import { absorbHumanHair } from "./absorbHumanHair";
import { humanHairTint } from "./humanHairTint";

/**
 * Read what makes an authored hair colour. No other place turns the word or the record into
 * numbers.
 *
 * A label is a colour of `HUMAN_HAIR_SWATCHES`. Gray hair is dark brown hair of
 * which a share has lost its pigment.
 *
 * @reference [charbaby](https://github.com/directed-games/charbaby): the share of white
 *   hairs of its salt and pepper hair, the middle of 0.18 and 0.45
 */
export function resolveHumanHairPigment(
  color: HumanHairColor,
): IHumanHairPigment {
  if (typeof color === "string")
    return color === "gray"
      ? { base: humanHairTint("darkBrown"), white: (0.18 + 0.45) / 2, dye: null }
      : { base: humanHairTint(color), white: 0, dye: null };
  const { eumelanin, pheomelanin, white, dye }: typeof color = color;
  return {
    base: absorbHumanHair(eumelanin, pheomelanin),
    white,
    dye: dye === undefined
      ? null
      : { ...dye, color: AutoMovieGeometryMath.srgbHexToLinearColor(dye.color) },
  };
}
