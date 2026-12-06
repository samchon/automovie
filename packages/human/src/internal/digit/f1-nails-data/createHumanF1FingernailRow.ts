import type { IAutoMovieHumanF1Nails } from "@automovie/interface";

import { HUMAN_F1_NAIL_PLATE } from "./HUMAN_F1_NAIL_PLATE";

/** F1 fingernail row with the shared fingernail aspect, lunula and wrap. */
export function createHumanF1FingernailRow(digit: string, segment: string, width: number, radius: number, thickness: number): IAutoMovieHumanF1Nails.IRow {
  return ({
    digit,
    segment,
    hand: true,
    proportions: {
      width,
      aspect: 0.91,
      radius,
      thickness,
      fold: HUMAN_F1_NAIL_PLATE,
      lunula: 1,
      wrap: 0.4,
    },
  });
}
