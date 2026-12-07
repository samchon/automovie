import type { HangBracedLimb } from "../../locomotion/HangBracedLimb";

/** Match the four-beat lateral pattern used by ladder ascent. */
export const ORDER: readonly HangBracedLimb[] = [
  "rightHand",
  "rightFoot",
  "leftHand",
  "leftFoot",
];
