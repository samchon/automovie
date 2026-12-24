import type { HumanHairColor } from "./HumanHairColor";
import type { IHumanHairPigment } from "./IHumanHairPigment";
import { humanHairTint } from "./humanHairTint";

/**
 * Read what makes an authored hair colour.
 *
 * A label is the measured colour of a group of people. Gray hair is dark brown hair of
 * which a share has lost its pigment.
 *
 * @reference [charbaby](https://github.com/directed-games/charbaby): the share of white
 *   hairs of its salt and pepper hair, the middle of 0.18 and 0.45
 */
export function resolveHumanHairPigment(color: HumanHairColor): IHumanHairPigment {
  return color === "gray"
    ? { base: humanHairTint("darkBrown"), white: (0.18 + 0.45) / 2, dye: null }
    : { base: humanHairTint(color), white: 0, dye: null };
}
