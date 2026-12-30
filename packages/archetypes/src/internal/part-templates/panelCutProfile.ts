import type { IAutoMoviePartOpening } from "@automovie/interface";

import type { PartMeasure } from "./mechanism/PartMeasure";

/** The wall compiler binds the dimensions and constructs the cut in its mounting plane. */
export function panelCutProfile(
  width: PartMeasure,
  height: PartMeasure,
  sill?: PartMeasure,
): IAutoMoviePartOpening["cut"] {
  return { type: "rectangle", width, height, ...(sill === undefined ? {} : { sill }) };
}
