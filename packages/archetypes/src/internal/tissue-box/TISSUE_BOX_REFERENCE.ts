import type { AutoMovieArchetypeTissueBox } from "../../models/props/household/AutoMovieArchetypeTissueBox";

/**
 * One carton of each kind for a hundred tissues. The outside and the mass of
 * the full box are a maker's; the board, the slot and the tissue's tip are
 * estimates.
 *
 * @reference [Tork 140280](https://www.torkglobal.com/gb/en/product/140280):
 *   flat facial tissue box 225 x 115 x 52 mm and 162.58 g gross
 * @reference [Tork 140278](https://www.torkglobal.com/gb/en/product/140278):
 *   cube facial tissue box 111 x 111 x 124 mm and 161.58 g gross
 */
export const TISSUE_BOX_REFERENCE: Readonly<{
  rectangular: Readonly<
    Record<AutoMovieArchetypeTissueBox.SharedDimension | "length" | "width", number>
  >;
  cube: Readonly<
    Record<AutoMovieArchetypeTissueBox.SharedDimension | "side", number>
  >;
}> = {
  rectangular: {
    length: 0.225,
    width: 0.115,
    height: 0.052,
    wallThickness: 0.002,
    slotLength: 0.13,
    slotWidth: 0.025,
    tipHeight: 0.04,
    tipThickness: 0.001,
    mass: 0.16258,
  },
  cube: {
    side: 0.111,
    height: 0.124,
    wallThickness: 0.002,
    slotLength: 0.06,
    slotWidth: 0.03,
    tipHeight: 0.04,
    tipThickness: 0.001,
    mass: 0.16158,
  },
};
