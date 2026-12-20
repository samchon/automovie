import { AutoMovieGeometryViewOutline } from "@automovie/geometry";
import type {
  IAutoMovieConstructionOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_CONSTRUCTION_VIEW_METRES } from "./HUMAN_CONSTRUCTION_VIEW_METRES";

/**
 * A complete length-valued source curve in metres, retaining its parameter,
 * scalar range and jets with respect to the normalized source parameter.
 * Those jets have the value's units; they are not station derivatives.
 *
 * @param outline The curve, millimetres of station and value.
 * @returns The curve, metres.
 */
export function humanConstructionViewLength(
  outline: IAutoMovieViewPart.IOutline,
): IAutoMovieConstructionOutline {
  return AutoMovieGeometryViewOutline.scale(
    outline,
    HUMAN_CONSTRUCTION_VIEW_METRES,
    HUMAN_CONSTRUCTION_VIEW_METRES,
  );
}
