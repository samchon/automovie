import type { IAutoMovieGarmentSectionMeasure } from "@automovie/interface";

/** Read one measured quarter of a named wearer section. */
export function declareQuarter(
  section: string,
  arc: IAutoMovieGarmentSectionMeasure["arc"],
): IAutoMovieGarmentSectionMeasure {
  return { type: "section", section, arc };
}
