import type { AutoMovieMotionHumanChannel } from "@automovie/interface";

import type { IDistal as IHumanPerformanceHitsDistal } from "./IDistal";

/**
 * The distal long segment of the limb a striking weapon's channel names: the
 * forearm of an arm or hand, the shank of a leg; none for the head, trunk or
 * root, which strike with no limb.
 */
export function distal(
  channel: AutoMovieMotionHumanChannel,
): IHumanPerformanceHitsDistal | undefined {
  switch (channel) {
    case "leftArm":
    case "leftHand":
      return "leftLowerArm";
    case "rightArm":
    case "rightHand":
      return "rightLowerArm";
    case "leftLeg":
      return "leftLowerLeg";
    case "rightLeg":
      return "rightLowerLeg";
    case "root":
    case "trunk":
    case "head":
      return undefined;
  }
}
