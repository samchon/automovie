import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * The holding shoulder's bone, by the holding side.
 */
export const UPPER_ARM: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieCoreBoneIndex.leftUpperArm,
  right: AutoMovieCoreBoneIndex.rightUpperArm,
};
