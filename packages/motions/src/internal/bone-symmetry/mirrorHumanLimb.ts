import type { AutoMovieHumanLimb } from "@automovie/interface";

/**
 * The same limb on the other side.
 */
export function mirrorHumanLimb(limb: AutoMovieHumanLimb): AutoMovieHumanLimb {
  switch (limb) {
    case "leftArm":
      return "rightArm";
    case "rightArm":
      return "leftArm";
    case "leftLeg":
      return "rightLeg";
    case "rightLeg":
      return "leftLeg";
  }
}
