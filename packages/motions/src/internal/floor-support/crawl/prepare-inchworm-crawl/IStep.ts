import type { InchwormLimb } from "../InchwormLimb";

/**
 * The limb's step number and the stance it arrives at.
 */
export type IStep = {
  limb: InchwormLimb;
  n: number;
  stance: number;
};
