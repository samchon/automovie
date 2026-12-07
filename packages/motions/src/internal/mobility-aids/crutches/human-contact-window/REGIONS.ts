import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/**
 * The surface region each part touches with when a window names no `region`:
 * a foot's sole, a hand's palm, the seat bones, the upper back, the outer
 * face of an arm segment, the front of a thigh and a knee, the back of the
 * head and the breastbone. The one table the audits read a window's contact
 * point from.
 */
export const REGIONS: Readonly<
  Record<IAutoMovieMotionHumanContactWindow["part"], AutoMovieHumanoidRegion>
> = {
  leftFoot: "soleLeft",
  rightFoot: "soleRight",
  leftHand: "palmLeft",
  rightHand: "palmRight",
  seat: "seat",
  back: "upperBack",
  leftUpperArm: "upperArmLeft",
  rightUpperArm: "upperArmRight",
  leftLowerArm: "forearmLeft",
  rightLowerArm: "forearmRight",
  leftUpperLeg: "thighFrontLeft",
  rightUpperLeg: "thighFrontRight",
  leftLowerLeg: "kneeLeft",
  rightLowerLeg: "kneeRight",
  head: "headBack",
  chest: "sternum",
};
