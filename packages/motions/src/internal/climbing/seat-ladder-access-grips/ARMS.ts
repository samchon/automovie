import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
} from "@automovie/interface";

/**
 * Each arm's hand, forearm and upper-arm bones and its limb.
 */
export const ARMS: Record<
  AutoMovieHumanSide,
  { hand: number; lower: number; upper: number; limb: AutoMovieHumanLimb }
> = {
  left: {
    hand: AutoMovieCoreBoneIndex.leftHand,
    lower: AutoMovieCoreBoneIndex.leftLowerArm,
    upper: AutoMovieCoreBoneIndex.leftUpperArm,
    limb: "leftArm",
  },
  right: {
    hand: AutoMovieCoreBoneIndex.rightHand,
    lower: AutoMovieCoreBoneIndex.rightLowerArm,
    upper: AutoMovieCoreBoneIndex.rightUpperArm,
    limb: "rightArm",
  },
};
