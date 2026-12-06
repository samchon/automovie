import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * Whether a posture's limb goals hold a limb.
 */
export function prepareHeld(
  limb: AutoMovieHumanLimb,
): (limbs: IAutoMovieMotionHumanPosture["limbs"]) => boolean {
  switch (limb) {
    case "leftArm":
      return ({ leftArm }) => leftArm !== undefined;
    case "rightArm":
      return ({ rightArm }) => rightArm !== undefined;
    case "leftLeg":
      return ({ leftLeg }) => leftLeg !== undefined;
    case "rightLeg":
      return ({ rightLeg }) => rightLeg !== undefined;
  }
}
