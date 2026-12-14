import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * A hand's wrist bone, by the side.
 */
export const HAND_BONE: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieCoreBoneIndex.leftHand,
  right: AutoMovieCoreBoneIndex.rightHand,
};
