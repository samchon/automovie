import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * The bracing side's knee bone, by the side.
 */
export const KNEE: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieCoreBoneIndex.leftLowerLeg,
  right: AutoMovieCoreBoneIndex.rightLowerLeg,
};
