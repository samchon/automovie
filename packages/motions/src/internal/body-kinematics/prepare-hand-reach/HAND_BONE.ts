import type { AutoMovieHumanSide } from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/**
 * A hand's wrist bone, by the side.
 */
export const HAND_BONE: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieEngineBoneIndex.leftHand,
  right: AutoMovieEngineBoneIndex.rightHand,
};
