import type { AutoMovieHumanSide } from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/**
 * The bracing side's knee bone, by the side.
 */
export const KNEE: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieEngineBoneIndex.leftLowerLeg,
  right: AutoMovieEngineBoneIndex.rightLowerLeg,
};
