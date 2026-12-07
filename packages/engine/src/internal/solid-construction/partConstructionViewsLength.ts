import type {
  IAutoMovieConstructionOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieEngineViewOutline } from "../../geometry/AutoMovieEngineViewOutline";
import { CONSTRUCTION_VIEWS_SCALE } from "./CONSTRUCTION_VIEWS_SCALE";

/**
 * Convert a length-valued outline to millimetres.
 *
 * Stations, values and parameter endpoints scale together; named knots and
 * parameter identity survive without sampling. The copy is caller-owned.
 */
export function partConstructionViewsLength(
  outline: IAutoMovieConstructionOutline,
): IAutoMovieViewPart.IOutline {
  return AutoMovieEngineViewOutline.scale(
    outline,
    CONSTRUCTION_VIEWS_SCALE,
    CONSTRUCTION_VIEWS_SCALE,
  );
}
