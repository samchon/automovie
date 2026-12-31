import type {
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";

import { GARMENT_QUARTERS } from "./GARMENT_QUARTERS";
import { garmentLimits } from "./garmentLimits";

/** The wearer query admits named sections. A standalone draft states its arc limits. */
export function sectionLimits(
  path: string,
  source: string | AutoMovieArchetypeShirt.IQuarters<IAutoMovieGarmentDeclaration.Formula>,
): IAutoMovieGarmentLimit[] {
  return typeof source === "string"
    ? []
    : garmentLimits(path, source, GARMENT_QUARTERS, {
        above: 0,
        reason: "a skin arc is positive",
      });
}
