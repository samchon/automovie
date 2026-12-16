import type { IHumanDigitNailRow } from "../../limbs/nails/IHumanDigitNailRow";
import { HUMAN_F1_NAIL_PLATE } from "./HUMAN_F1_NAIL_PLATE";

/** Fingernail with the measured aspect ratio and shared fold estimates. */
export function createHumanF1FingernailRow(
  digit: string,
  segment: string,
  width: number,
  radius: number,
  thickness: number,
): IHumanDigitNailRow {
  return {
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
  };
}
