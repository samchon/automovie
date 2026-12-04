import type { IAutoMovieHumanF1, IAutoMovieHumanF1Placement } from "@automovie/interface";

import { assemble } from "./assemble";
import { LAYER_MM } from "./LAYER_MM";
import { constructionFrom } from "./constructionFrom";

export function construction(
  layer: number = LAYER_MM,
  pose?: IAutoMovieHumanF1Placement.IPose,
): IAutoMovieHumanF1.IConstruction {
  return constructionFrom(assemble(pose), layer);
}
