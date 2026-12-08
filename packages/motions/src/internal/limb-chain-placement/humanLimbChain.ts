import type {
  AutoMovieHumanLimb,
  IAutoMoviePlantChain,
} from "@automovie/interface";

/**
 * The chain of a limb.
 * Parameter limb: The limb.
 * Returns: Its three bones.
 */
export function humanLimbChain(limb: AutoMovieHumanLimb): IAutoMoviePlantChain {
  switch (limb) {
    case "leftArm":
      return {
        upper: "leftUpperArm",
        lower: "leftLowerArm",
        effector: "leftHand",
      };
    case "rightArm":
      return {
        upper: "rightUpperArm",
        lower: "rightLowerArm",
        effector: "rightHand",
      };
    case "leftLeg":
      return {
        upper: "leftUpperLeg",
        lower: "leftLowerLeg",
        effector: "leftFoot",
      };
    case "rightLeg":
      return {
        upper: "rightUpperLeg",
        lower: "rightLowerLeg",
        effector: "rightFoot",
      };
  }
}
