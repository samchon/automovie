import type {
  AutoMovieVector3Tuple,
  IAutoMovieColor,
} from "@automovie/interface";

import type { HumanHairColor } from "./HumanHairColor";
import type { IHumanHairBlend } from "./IHumanHairBlend";
import type { IHumanHairPigment } from "./IHumanHairPigment";
import { humanHairTint } from "./humanHairTint";
import { lightenHumanHair } from "./lightenHumanHair";
import { resolveHumanHairPigment } from "./resolveHumanHairPigment";

/**
 * Read how the hairs of one head differ in colour, null where they do not.
 *
 * @param color Authored colour.
 * @param turn Change of a colour before it is drawn, none by default.
 */
export function blendHumanHair(
  color: HumanHairColor,
  turn: (color: IAutoMovieColor) => IAutoMovieColor = (
    own: IAutoMovieColor,
  ): IAutoMovieColor => own,
): IHumanHairBlend | null {
  const { base, white, dye }: IHumanHairPigment = resolveHumanHairPigment(
    color,
  );
  if (white === 0 && dye === null) return null;
  const lightest: IAutoMovieColor = lightenHumanHair(color, turn);
  const over = (own: IAutoMovieColor): AutoMovieVector3Tuple => {
    const { r, g, b }: IAutoMovieColor = turn(own);
    return [
      Math.min(1, r / lightest.r),
      Math.min(1, g / lightest.g),
      Math.min(1, b / lightest.b),
    ];
  };
  return {
    share: white,
    pigment: over(base),
    white: over(humanHairTint("white")),
    dye: dye === null
      ? null
      : {
          colour: over(dye.color),
          strength: dye.strength,
          from: dye.from,
          to: dye.to,
        },
  };
}
