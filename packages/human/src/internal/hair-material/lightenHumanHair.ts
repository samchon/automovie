import type { IAutoMovieColor } from "@automovie/interface";

import type { HumanHairColor } from "./HumanHairColor";
import type { IHumanHairPigment } from "./IHumanHairPigment";
import { humanHairTint } from "./humanHairTint";
import { resolveHumanHairPigment } from "./resolveHumanHairPigment";

/**
 * Linear colour of which every hair of a head is a darker one, channel by channel.
 *
 * Pictures and vertex colours only darken, so the material shows this colour.
 *
 * @param color Authored colour.
 * @param turn Change of a colour before it is drawn, none by default.
 */
export function lightenHumanHair(
  color: HumanHairColor,
  turn: (color: IAutoMovieColor) => IAutoMovieColor = (
    own: IAutoMovieColor,
  ): IAutoMovieColor => own,
): IAutoMovieColor {
  const { base, white, dye }: IHumanHairPigment = resolveHumanHairPigment(
    color,
  );
  const shown: IAutoMovieColor[] = [
    ...(white < 1 ? [base] : []), ...(white > 0 ? [humanHairTint("white")] : []), ...(dye === null ? [] : [dye.color]),
  ].map(turn);
  return {
    r: Math.max(...shown.map(({ r }: IAutoMovieColor): number => r)),
    g: Math.max(...shown.map(({ g }: IAutoMovieColor): number => g)),
    b: Math.max(...shown.map(({ b }: IAutoMovieColor): number => b)),
    a: 1,
    hex: null,
  };
}
