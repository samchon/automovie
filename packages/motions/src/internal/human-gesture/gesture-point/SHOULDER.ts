import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * A hand's shoulder bone, by the side.
 */
export const SHOULDER: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieEngineBoneIndex.leftUpperArm,
  right: AutoMovieEngineBoneIndex.rightUpperArm,
};
