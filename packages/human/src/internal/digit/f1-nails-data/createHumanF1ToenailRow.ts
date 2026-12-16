import type { IHumanDigitNailRow } from "../../limbs/nails/IHumanDigitNailRow";
import { HUMAN_F1_NAIL_PLATE } from "./HUMAN_F1_NAIL_PLATE";

/** Leave the crown radius to the measured bed when no radius is known. */
export function createHumanF1ToenailRow(
  digit: string,
  segment: string,
  width: number,
  aspect: number,
  thickness: number,
  wrap: number,
): IHumanDigitNailRow {
  return {
    digit,
    segment,
    hand: false,
    proportions: {
      width,
      aspect,
      radius: null,
      thickness,
      fold: HUMAN_F1_NAIL_PLATE,
      lunula: 1,
      wrap,
    },
  };
}
