import type { IAutoMovieHumanF1Nails } from "@automovie/interface";

import { HUMAN_F1_NAIL_PLATE } from "./HUMAN_F1_NAIL_PLATE";

/** F1 toenail row; a null radius leaves the plate's curvature to its width. */
export function createHumanF1ToenailRow(digit: string, segment: string, width: number, aspect: number, radius: number | null, thickness: number, wrap: number): IAutoMovieHumanF1Nails.IRow {
  return ({
    digit,
    segment,
    hand: false,
    proportions: {
      width,
      aspect,
      radius,
      thickness,
      fold: HUMAN_F1_NAIL_PLATE,
      lunula: 1,
      wrap,
    },
  });
}
