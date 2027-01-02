import type { AutoMovieArchetypeTissueBox } from "../../../templates/props/household/AutoMovieArchetypeTissueBox";

export const TISSUE_BOX_REFERENCE: Readonly<{
  rectangular: Readonly<Record<AutoMovieArchetypeTissueBox.SharedDimension | "length" | "width", number>>;
  cube: Readonly<Record<AutoMovieArchetypeTissueBox.SharedDimension | "side", number>>;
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
