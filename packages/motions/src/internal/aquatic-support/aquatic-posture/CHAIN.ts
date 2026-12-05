import type { Limb } from "./Limb";

/**
 * The bones of each limb's own chain, which a goal riding the limb reads.
 */
export const CHAIN: Readonly<Record<Limb, RegExp>> = {
  leftArm: /^left(UpperArm|LowerArm|Hand)$/,
  rightArm: /^right(UpperArm|LowerArm|Hand)$/,
  leftLeg: /^left(UpperLeg|LowerLeg|Foot)$/,
  rightLeg: /^right(UpperLeg|LowerLeg|Foot)$/,
};
