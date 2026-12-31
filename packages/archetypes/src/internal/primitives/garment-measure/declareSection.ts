import type { IAutoMovieGarmentSum } from "@automovie/interface";

import { QUARTERS } from "./QUARTERS";

/** Sum the four measured quarters of a named wearer section. */
export function declareSection(section: string): IAutoMovieGarmentSum {
  return {
    type: "sum",
    values: QUARTERS.map((arc) => ({ type: "section", section, arc })),
  };
}
