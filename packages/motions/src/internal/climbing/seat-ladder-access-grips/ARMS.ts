import { AutoMovieEngineBoneIndex } from "@automovie/engine";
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
    hand: AutoMovieEngineBoneIndex.leftHand,
    lower: AutoMovieEngineBoneIndex.leftLowerArm,
    upper: AutoMovieEngineBoneIndex.leftUpperArm,
    limb: "leftArm",
  },
  right: {
    hand: AutoMovieEngineBoneIndex.rightHand,
    lower: AutoMovieEngineBoneIndex.rightLowerArm,
    upper: AutoMovieEngineBoneIndex.rightUpperArm,
    limb: "rightArm",
  },
};
