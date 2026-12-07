import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * The bracing side's thigh bone, by the side.
 */
export const THIGH: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieEngineBoneIndex.leftUpperLeg,
  right: AutoMovieEngineBoneIndex.rightUpperLeg,
};
