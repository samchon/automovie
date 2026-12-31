import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSectionMeasure,
} from "@automovie/interface";

import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";

/** Name the wearer's section or supply independent flat drafting dimensions. */
export function sectionArc(
  source: string | AutoMovieArchetypeShirt.IQuarters<IAutoMovieGarmentDeclaration.Formula>,
  arc: IAutoMovieGarmentSectionMeasure["arc"],
): IAutoMovieGarmentDeclaration.Formula {
  return typeof source === "string"
    ? { type: "section", section: source, arc }
    : source[arc];
}
