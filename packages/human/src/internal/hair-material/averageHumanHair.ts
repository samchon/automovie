import type { IAutoMovieColor } from "@automovie/interface";

import type { HumanHairColor } from "./HumanHairColor";
import type { IHumanHairPigment } from "./IHumanHairPigment";
import { humanHairTint } from "./humanHairTint";
import { resolveHumanHairPigment } from "./resolveHumanHairPigment";

/** Mean linear colour of the hairs at their roots, which a single modelled hair and the skin between roots take. */
export function averageHumanHair(color: HumanHairColor): IAutoMovieColor {
  const { base, white }: IHumanHairPigment = resolveHumanHairPigment(color);
  const pale: IAutoMovieColor = humanHairTint("white");
  const mix = (own: number, bare: number): number => own + white * (bare - own);
  return {
    r: mix(base.r, pale.r),
    g: mix(base.g, pale.g),
    b: mix(base.b, pale.b),
    a: 1,
    hex: null,
  };
}
