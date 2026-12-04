import type { Fore } from "./Fore";
import type { Bone } from "./Bone";

/**
 * Each fore limb's shoulder blade, which is also the id of the part that
 * draws it.
 */
export const BONES: Readonly<Record<Fore, Bone>> = {
  leftFore: "leftForeScapula",
  rightFore: "rightForeScapula",
};
