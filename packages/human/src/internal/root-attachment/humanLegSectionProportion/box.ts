import type { IAutoMovieHumanLegSectionProportion } from "@automovie/interface";

import { at } from "./at";

export function box(
  girth: number,
  share: number,
): IAutoMovieHumanLegSectionProportion.IBoxResult {
  const { ratio, fullness } = at(share);
  const diagonal: number = Math.sqrt(ratio * ratio + 1);
  const depth: number =
    girth / (2 * (diagonal + fullness * (ratio + 1 - diagonal)));
  return { breadth: ratio * depth, depth };
}
