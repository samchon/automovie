import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * The holding shoulder's bone, by the holding side.
 */
export const UPPER_ARM: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieEngineBoneIndex.leftUpperArm,
  right: AutoMovieEngineBoneIndex.rightUpperArm,
};
