import type { AutoMovieMotionHumanChannel } from "@automovie/interface";

import type { IDistal as IHumanPerformanceHitsDistal } from "./IDistal";

/**
 * The distal segment of the limb a striking weapon's channel names.
 */
export function distal(channel: AutoMovieMotionHumanChannel): IHumanPerformanceHitsDistal {
  switch (channel) {
    case "leftArm":
      return "leftLowerArm";
    case "rightArm":
      return "rightLowerArm";
    case "leftLeg":
    case "leftHand":
      return "leftLowerLeg";
    case "root":
    case "trunk":
    case "head":
    case "rightLeg":
    case "rightHand":
      return "rightLowerLeg";
  }
}
