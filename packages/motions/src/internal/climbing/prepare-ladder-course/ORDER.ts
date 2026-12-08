import type { IPart } from "./IPart";

/**
 * The beat order of the four-beat lateral pattern for a right-handed
 * climber; a left-handed one starts from its left half.
 */
export const ORDER: readonly IPart[] = [
  { limb: "rightHand", side: "right", hand: true },
  { limb: "rightFoot", side: "right", hand: false },
  { limb: "leftHand", side: "left", hand: true },
  { limb: "leftFoot", side: "left", hand: false },
];
