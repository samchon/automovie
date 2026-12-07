import type { Limb } from "./Limb";

/**
 * The bones each limb's fit moves the place of: those below its chain's first
 * bone (`HumanLimbFit.chain`), the digits of an arm's hand included.
 */
export const DESCENDANTS: Readonly<Record<Limb, readonly RegExp[]>> = {
  leftArm: [
    /^leftLowerArm$/,
    /^leftHand$/,
    /^left(Thumb|Index|Middle|Ring|Little)/,
  ],
  rightArm: [
    /^rightLowerArm$/,
    /^rightHand$/,
    /^right(Thumb|Index|Middle|Ring|Little)/,
  ],
  leftLeg: [/^leftLowerLeg$/, /^leftFoot$/, /^leftToes$/],
  rightLeg: [/^rightLowerLeg$/, /^rightFoot$/, /^rightToes$/],
};
