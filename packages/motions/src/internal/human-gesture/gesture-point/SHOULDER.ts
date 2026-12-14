import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * A hand's shoulder bone, by the side.
 */
export const SHOULDER: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieCoreBoneIndex.leftUpperArm,
  right: AutoMovieCoreBoneIndex.rightUpperArm,
};
