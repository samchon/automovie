import type { IAutoMovieGarmentSolid } from "@automovie/interface";

import { GARMENT_FASTENERS } from "../garment-pattern/GARMENT_FASTENERS";
import { garmentBuckle } from "./garmentBuckle";

/**
 * A metal buckle frame sized to a belt's width.
 *
 * Density follows typical zinc/steel hardware (~7000 kg/m³).
 * ESTIMATE: frame bar width, opening length, depth and surface finish.
 */
export function defaultBeltBuckle(): IAutoMovieGarmentSolid.IBody {
  return garmentBuckle(
    { left: "buckle.left", right: "buckle.right" },
    7000,
    GARMENT_FASTENERS.slider.material,
  );
}
