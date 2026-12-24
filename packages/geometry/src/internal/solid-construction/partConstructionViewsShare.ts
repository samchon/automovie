import type { IAutoMovieConstructionOutline } from "@automovie/interface";

import type { IAutoMovieViewPart } from "../../geometry/loft/IAutoMovieViewPart";
import { AutoMovieGeometryViewOutline } from "../../geometry/surface/AutoMovieGeometryViewOutline";
import { CONSTRUCTION_VIEWS_SCALE } from "./CONSTRUCTION_VIEWS_SCALE";

/**
 * Convert a dimensionless outline's stations to millimetres.
 *
 * Only stations and parameter endpoints scale; values stay shares, and no
 * parameter is inferred from sections. The copy is caller-owned.
 */
export function partConstructionViewsShare(
  outline: IAutoMovieConstructionOutline,
): IAutoMovieViewPart.IOutline {
  return AutoMovieGeometryViewOutline.scale(
    outline,
    CONSTRUCTION_VIEWS_SCALE,
    1,
  );
}
