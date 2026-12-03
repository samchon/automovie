import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

/*
 * The limb a contact part belongs to; none for the head, the trunk and the seat.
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
