import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

/**
 * Return the limb containing a contact part.
 *
 * Head, trunk and seat contacts have no owning limb.
 */
export function findHumanContactLimb(
  part: IAutoMovieMotionHumanPreparedContact["part"],
): AutoMovieHumanLimb | undefined {
  switch (part) {
    case "leftFoot":
    case "leftLowerLeg":
    case "leftUpperLeg":
      return "leftLeg";
    case "rightFoot":
    case "rightLowerLeg":
    case "rightUpperLeg":
      return "rightLeg";
    case "leftHand":
    case "leftLowerArm":
    case "leftUpperArm":
      return "leftArm";
    case "rightHand":
    case "rightLowerArm":
    case "rightUpperArm":
      return "rightArm";
    case "seat":
    case "back":
    case "head":
    case "chest":
      return undefined;
  }
}
