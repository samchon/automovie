import { AutoMovieEngineViewOutline } from "@automovie/engine";
import type { IAutoMovieConstructionOutline, IAutoMovieViewPart } from "@automovie/interface";

import { METRES } from "./METRES";

export function length(
  outline: IAutoMovieViewPart.IOutline,
): IAutoMovieConstructionOutline {
  return AutoMovieEngineViewOutline.scale(outline, METRES, METRES);
}
