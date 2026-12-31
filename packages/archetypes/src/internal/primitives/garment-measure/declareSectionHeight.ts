import type { IAutoMovieGarmentSectionHeight } from "@automovie/interface";

/** Read the vertical coordinate of a named section centre. */
export function declareSectionHeight(section: string): IAutoMovieGarmentSectionHeight {
  return { type: "section-height", section };
}
