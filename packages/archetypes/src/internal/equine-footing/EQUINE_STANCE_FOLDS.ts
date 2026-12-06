import type { EquineStanceRowsFold } from "./EquineStanceRowsFold";

/**
 * Folded limbs' joint turns, degrees, shoulder or hip first, positive swinging
 * the distal end back: authored poses.
 */
export const EQUINE_STANCE_FOLDS: Readonly<
  Record<EquineStanceRowsFold, readonly [number, number, number, number]>
> = {
  foreLift: [25, 10, 95, 40],
  hindLift: [-20, 15, -50, 30],
  rear: [-40, -10, 100, 20],
  kick: [45, -10, 20, 10],
};
