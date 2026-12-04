import type { IMotionKeyFraction } from "./IMotionKeyFraction";

/** Exact arithmetic used only while preparing curves and their proofs. */
export const MOTION_KEY_ZERO: IMotionKeyFraction = {
  numerator: 0n,
  denominator: 1n,
};
