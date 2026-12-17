import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
} from "@automovie/interface";

import { motionHumanChannel } from "../../action-channels/motionHumanChannel";

/**
 * The limb a bone belongs to, a hand's digits among its arm.
 */
export function limbOf(
  bone: AutoMovieHumanoidBone,
): AutoMovieHumanLimb | undefined {
  const channel: AutoMovieMotionHumanChannel = motionHumanChannel(bone);
  switch (channel) {
    case "leftArm":
    case "leftHand":
      return "leftArm";
    case "rightArm":
    case "rightHand":
      return "rightArm";
    case "leftLeg":
    case "rightLeg":
      return channel;
    case "root":
    case "trunk":
    case "head":
      return undefined;
  }
}
