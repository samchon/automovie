import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { GARMENT_QUARTERS } from "./GARMENT_QUARTERS";

/** State the four arcs of a named girth in the wearer's own frame. */
export function sectionGirth(
  source: number | string,
): IAutoMovieGarmentDeclaration.Formula {
  return typeof source === "number"
    ? source
    : {
        type: "sum",
        values: GARMENT_QUARTERS.map((arc) => ({
          type: "section",
          section: source,
          arc,
        })),
      };
}
