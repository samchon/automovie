import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * The bracing side's thigh bone, by the side.
 */
export const THIGH: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieCoreBoneIndex.leftUpperLeg,
  right: AutoMovieCoreBoneIndex.rightUpperLeg,
};
